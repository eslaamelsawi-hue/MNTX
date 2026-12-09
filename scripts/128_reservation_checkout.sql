-- Card seats settle against Whop rather than a screenshot, so a reservation
-- needs somewhere to keep the checkout it was sent to (that id, or the
-- reference in the payment's metadata, is what the verify call matches on)
-- and when the money actually landed.
ALTER TABLE public.mentorship_reservations
  ADD COLUMN IF NOT EXISTS provider_checkout_id TEXT,
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_mentorship_reservations_checkout
  ON public.mentorship_reservations(provider_checkout_id);
