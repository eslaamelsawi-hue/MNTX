-- Richer invoices, and the manual payment methods clients are asked to use.
--
-- An invoice could only carry a title, an amount and a note, so anything
-- itemised had to be crammed into the title. It now has a description, line
-- items, a reference of your own, and the payment method the client should
-- send the money through.
--
-- The methods themselves are rows rather than code, so a new wallet or bank
-- (UrPay, Mobily Pay, STC Bank, anything else) can be added and edited from
-- the dashboard without a deploy.
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS items JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS reference TEXT,
  ADD COLUMN IF NOT EXISTS payment_method_id UUID;

CREATE TABLE IF NOT EXISTS public.payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_ar TEXT,
  -- The account itself: number, IBAN, wallet id — whatever the client sends to.
  account_details TEXT,
  -- How to pay, in the client's words.
  instructions TEXT,
  instructions_ar TEXT,
  is_active BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.invoices
  DROP CONSTRAINT IF EXISTS invoices_payment_method_id_fkey;
ALTER TABLE public.invoices
  ADD CONSTRAINT invoices_payment_method_id_fkey
  FOREIGN KEY (payment_method_id) REFERENCES public.payment_methods(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_payment_methods_active ON public.payment_methods(is_active, sort_order);

ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

-- Matches this project's other policies; see scripts/124 on why they are
-- unrestricted and what it would take to narrow them.
DO $$ BEGIN
  CREATE POLICY "Service role full access" ON public.payment_methods
    FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Seeded inactive on purpose: each needs its account details filled in
-- before a client should ever be pointed at it.
INSERT INTO public.payment_methods (name, name_ar, sort_order, is_active)
SELECT * FROM (VALUES
  ('UrPay',     'يو آر باي',    1, false),
  ('Mobily Pay','موبايلي باي',  2, false),
  ('STC Bank',  'بنك إس تي سي', 3, false)
) AS seed(name, name_ar, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.payment_methods);
