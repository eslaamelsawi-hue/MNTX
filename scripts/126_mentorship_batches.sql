-- Seats were counted across every approval ever made, so once five people
-- had been approved the form was shut for good — there was no way to open a
-- new batch without un-approving someone.
--
-- Applications now record which batch they were approved into, and the seat
-- count only looks at the batch that is currently open. The open batch and
-- its number of seats are admin settings, so a new intake is a dashboard
-- change rather than a deploy.
ALTER TABLE public.mentorship_applications
  ADD COLUMN IF NOT EXISTS batch TEXT;

CREATE INDEX IF NOT EXISTS idx_mentorship_applications_batch
  ON public.mentorship_applications(batch, status);

-- Everyone approved so far belongs to the batches that ran before this
-- change; stamping them keeps them out of the new batch's seat count.
UPDATE public.mentorship_applications
SET batch = to_char(COALESCE(approved_at, created_at), 'YYYY-MM')
WHERE batch IS NULL AND status = 'approved';
