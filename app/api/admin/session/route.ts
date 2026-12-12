import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export const dynamic = "force-dynamic"

/**
 * Whether the caller still has a dashboard session.
 *
 * The session cookie is httpOnly, which is what stops a script on the page
 * from reading it — and also what stops the dashboard from checking for it
 * in `document.cookie`. It asks here instead, so a refresh doesn't look like
 * a logged-out visitor.
 */
export async function GET() {
  const cookieStore = await cookies()
  const token = cookieStore.get("admin_session")?.value
  if (!token) return NextResponse.json({ authenticated: false })

  try {
    const parts = atob(token).split(":")
    const kind = parts[0]
    if (kind !== "admin" && kind !== "mentor") return NextResponse.json({ authenticated: false })

    // Matches the cookie's own 24-hour lifetime, so an expired token is
    // treated as expired even if the browser still holds it.
    const issuedAt = Number(parts[parts.length - 1])
    const fresh = Number.isFinite(issuedAt) && Date.now() - issuedAt < 24 * 60 * 60 * 1000
    if (!fresh) return NextResponse.json({ authenticated: false })

    return NextResponse.json({ authenticated: true, kind })
  } catch {
    return NextResponse.json({ authenticated: false })
  }
}
