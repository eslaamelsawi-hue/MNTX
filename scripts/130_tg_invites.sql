-- One-use Telegram invite links, issued per purchase.
--
-- Replaces a third-party bot's pre-generated access tokens: Telegram's own
-- API makes a fresh link per buyer for free, with member_limit 1, so a link
-- dies the moment someone joins with it. Kept here so support can look up
-- what a buyer was sent, and so a refunded link can be revoked.
CREATE TABLE IF NOT EXISTS public.tg_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_ref TEXT,
  chat_id TEXT NOT NULL,
  invite_link TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'starter',
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tg_invites_order ON public.tg_invites(order_ref);
CREATE INDEX IF NOT EXISTS idx_tg_invites_created ON public.tg_invites(created_at DESC);

ALTER TABLE public.tg_invites ENABLE ROW LEVEL SECURITY;

-- Matches this project's other policies; see scripts/124.
DO $$ BEGIN
  CREATE POLICY "Service role full access" ON public.tg_invites
    FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
