-- Seats booked and paid for straight from the landing page.
--
-- The /apply funnel screens first and bills after approval. This is the other
-- shape: the visitor registers, signs the terms, pays, and the seat is held —
-- so everything that flow spreads across an application, a coupon and an
-- enrollment lives in one row here.
--
--   awaiting_payment     → registered and signed, nothing sent yet
--   pending_verification → says they've paid (proof, TX hash, or returned
--                          from the provider) — waiting on an admin
--   paid                 → an admin confirmed the money arrived
--   rejected             → an admin rejected it (reason in admin_note)
--   cancelled            → withdrawn or expired
--
-- Nothing in this table is ever marked paid by the customer's own browser;
-- the amount is recomputed server-side when the row is created.
CREATE TABLE IF NOT EXISTS public.mentorship_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- What the customer is shown and quotes back to us: RCPT-20261209-M9RK5.
  reference TEXT NOT NULL UNIQUE,
  -- Which intake the seat is held against, so counting matches the apply form.
  batch TEXT,

  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  country_code TEXT,
  telegram_username TEXT,
  discord_username TEXT,
  trading_level TEXT,
  blocker TEXT,

  -- The terms, as signed. Kept as evidence that the no-refund policy was
  -- shown and accepted before any money moved.
  terms_accepted BOOLEAN NOT NULL DEFAULT false,
  risk_accepted BOOLEAN NOT NULL DEFAULT false,
  refund_accepted BOOLEAN NOT NULL DEFAULT false,
  signature TEXT,
  signed_at TIMESTAMPTZ,

  payment_method TEXT NOT NULL,
  -- Set when payment_method = 'manual': which row of payment_methods.
  payment_method_id UUID,
  amount_usd NUMERIC NOT NULL,
  amount_egp NUMERIC,
  usd_to_egp NUMERIC,
  -- The provider's own id, when one exists (OKX order, Whop checkout).
  provider_order_id TEXT,

  proof_key TEXT,
  proof_reference TEXT,
  status TEXT NOT NULL DEFAULT 'awaiting_payment'
    CHECK (status IN ('awaiting_payment', 'pending_verification', 'paid', 'rejected', 'cancelled')),
  admin_note TEXT,
  sessions INTEGER,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mentorship_reservations_status
  ON public.mentorship_reservations(status);
CREATE INDEX IF NOT EXISTS idx_mentorship_reservations_batch
  ON public.mentorship_reservations(batch, status);
CREATE INDEX IF NOT EXISTS idx_mentorship_reservations_email
  ON public.mentorship_reservations(email);

ALTER TABLE public.mentorship_reservations
  DROP CONSTRAINT IF EXISTS mentorship_reservations_payment_method_id_fkey;
ALTER TABLE public.mentorship_reservations
  ADD CONSTRAINT mentorship_reservations_payment_method_id_fkey
  FOREIGN KEY (payment_method_id) REFERENCES public.payment_methods(id) ON DELETE SET NULL;

ALTER TABLE public.mentorship_reservations ENABLE ROW LEVEL SECURITY;

-- Matches this project's other policies; see scripts/124 on why they are
-- unrestricted and what it would take to narrow them.
DO $$ BEGIN
  CREATE POLICY "Service role full access" ON public.mentorship_reservations
    FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
