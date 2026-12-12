import { NextResponse } from "next/server"

/**
 * GET /api/tg-bot/setup
 * Diagnostic endpoint — tests whether the Telegram bot is correctly configured.
 * Tries to create an invite link and returns a detailed result.
 * Remove or protect this endpoint in production after setup is confirmed.
 */
export async function GET() {
  const token = process.env.TG_BOT_TOKEN
  // One channel or several, comma-separated — each is checked on its own.
  const chatIds = (process.env.TG_CHAT_ID ?? "").split(",").map((id) => id.trim()).filter(Boolean)
  const chatId = chatIds[0]

  const checks: Record<string, string> = {}

  if (!token) {
    checks.TG_BOT_TOKEN = "❌ NOT SET"
  } else {
    checks.TG_BOT_TOKEN = `✅ Set (starts with ${token.slice(0, 6)}...)`
  }

  if (!chatId) {
    checks.TG_CHAT_ID = "❌ NOT SET"
  } else {
    checks.TG_CHAT_ID = `✅ Set (${chatIds.length} channel${chatIds.length === 1 ? "" : "s"}: ${chatIds.join(", ")})`
  }

  if (!token || !chatId) {
    return NextResponse.json({
      ok: false,
      checks,
      error: "Missing env vars. Set TG_BOT_TOKEN and TG_CHAT_ID in Vercel.",
    })
  }

  // Test 1: get bot info
  const botRes = await fetch(`https://api.telegram.org/bot${token}/getMe`)
  const botData = await botRes.json() as { ok: boolean; result?: { username: string; id: number }; description?: string }

  if (!botData.ok) {
    return NextResponse.json({
      ok: false,
      checks,
      error: `Bot token invalid: ${botData.description}`,
    })
  }

  checks.bot_username = `✅ @${botData.result?.username} (id: ${botData.result?.id})`

  // Is anything else driving this bot? A membership service runs on a bot you
  // made and handed over, and it receives the bot's updates through a webhook
  // pointing at its own servers. That is what kicks people out. Revoking the
  // token in BotFather locks it out instantly and keeps the same @username.
  const hookRes = await fetch(`${"https://api.telegram.org"}/bot${token}/getWebhookInfo`)
  const hookData = await hookRes.json() as { ok: boolean; result?: { url?: string } }
  const hookUrl = hookData.result?.url
  checks.webhook = hookUrl
    ? `⚠️ this bot is driven by ${hookUrl} — that service is what removes people. Revoke the token in BotFather.`
    : "✅ nothing else is driving this bot"

  // Test 2: get chat info
  const chatRes = await fetch(`https://api.telegram.org/bot${token}/getChat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId }),
  })
  const chatData = await chatRes.json() as { ok: boolean; result?: { title: string; type: string }; description?: string }

  if (!chatData.ok) {
    return NextResponse.json({
      ok: false,
      checks,
      error: `Cannot access chat. Bot may not be a member. Error: ${chatData.description}`,
      hint: "Add the bot to your Telegram group/channel and make it an admin.",
    })
  }

  checks.chat_title = `✅ "${chatData.result?.title}" (type: ${chatData.result?.type})`

  // Test 2b: every configured channel, one at a time, so a problem names
  // the channel it belongs to.
  const perChannel: string[] = []
  let allChannelsOk = true
  for (const id of chatIds) {
    const res = await fetch(`${"https://api.telegram.org"}/bot${token}/getChat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: id }),
    })
    const info = await res.json() as { ok: boolean; result?: { title?: string }; description?: string }
    if (!info.ok) {
      allChannelsOk = false
      perChannel.push(`❌ ${id}: ${info.description} — add the bot as an admin there`)
      continue
    }

    const memberRes = await fetch(`${"https://api.telegram.org"}/bot${token}/getChatMember`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: id, user_id: botData.result?.id }),
    })
    const member = await memberRes.json() as {
      ok: boolean
      result?: { status?: string; can_invite_users?: boolean }
    }
    const canInvite = member.result?.can_invite_users === true
    if (!canInvite) allChannelsOk = false
    perChannel.push(
      `${canInvite ? "✅" : "❌"} "${info.result?.title}" (${id}) — ${member.result?.status}` +
        (canInvite ? "" : ', missing "Invite Users via Link"')
    )
  }
  checks.channels = perChannel.join(" | ")
  if (!allChannelsOk) {
    return NextResponse.json({
      ok: false,
      checks,
      error: "One or more channels aren't ready.",
      hint: 'Add the bot to each channel as an admin with "Invite Users via Link".',
    })
  }

  // Test 3: who else is an admin here.
  //
  // A membership bot left in the channel keeps enforcing its own list: it
  // kicks or bans anyone who joins through a link it didn't issue, which
  // looks exactly like "I joined and was thrown straight out".
  const adminsRes = await fetch(`${"https://api.telegram.org"}/bot${token}/getChatAdministrators`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId }),
  })
  const adminsData = await adminsRes.json() as {
    ok: boolean
    result?: { user: { id: number; is_bot: boolean; username?: string; first_name?: string } }[]
  }

  let otherBots: string[] = []
  if (adminsData.ok && adminsData.result) {
    const admins = adminsData.result.map((a) => a.user)
    otherBots = admins
      .filter((u) => u.is_bot && u.id !== botData.result?.id)
      .map((u) => (u.username ? `@${u.username}` : u.first_name ?? String(u.id)))
    checks.admins = admins
      .map((u) => `${u.is_bot ? "🤖" : "👤"} ${u.username ? `@${u.username}` : u.first_name ?? u.id}`)
      .join(", ")
    checks.other_bots = otherBots.length
      ? `⚠️ ${otherBots.join(", ")} — a membership bot here will kick people who join with our links. Remove it.`
      : "✅ no other bots are admin"
  }

  // Test 4: create a test invite link
  const inviteRes = await fetch(`https://api.telegram.org/bot${token}/createChatInviteLink`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, member_limit: 1, name: "Setup-Test" }),
  })
  const inviteData = await inviteRes.json() as { ok: boolean; result?: { invite_link: string }; description?: string }

  if (!inviteData.ok) {
    return NextResponse.json({
      ok: false,
      checks,
      error: `Cannot create invite link: ${inviteData.description}`,
      hint: "Make sure the bot is an admin with 'Invite users via link' permission.",
    })
  }

  checks.invite_link = `✅ Generated: ${inviteData.result?.invite_link}`

  return NextResponse.json({
    ok: true,
    checks,
    message: otherBots.length
      ? `Invite links work, but ${otherBots.join(", ")} is also an admin here — remove it, or it will keep kicking people who join with our links.`
      : "Everything is working correctly! Telegram invites will be sent on purchase.",
    otherBots,
    test_invite_link: inviteData.result?.invite_link,
  })
}
