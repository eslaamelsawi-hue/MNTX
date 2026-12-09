-- Columns earlier migrations add that this project's database never got.
--
-- Two live features were quietly failing because of them:
--
--   * /api/admin/articles writes summary_en, summary_ar, image_url and tags,
--     so saving a gold article with a summary or an image was rejected
--     (scripts/005).
--   * /api/messages/group-session always sends `category`, so every new
--     group-session message was rejected outright (scripts/060).
--
-- Both originals are rerun here rather than edited, so a database that did
-- get them is left exactly as it is.
ALTER TABLE public.gold_articles
  ADD COLUMN IF NOT EXISTS image_url  TEXT   DEFAULT '',
  ADD COLUMN IF NOT EXISTS summary_en TEXT   DEFAULT '',
  ADD COLUMN IF NOT EXISTS summary_ar TEXT   DEFAULT '',
  ADD COLUMN IF NOT EXISTS tags       TEXT[] DEFAULT '{}';

ALTER TABLE public.group_chat_messages
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'general';

CREATE INDEX IF NOT EXISTS idx_group_chat_category
  ON public.group_chat_messages(category);

-- Deliberately not added:
--   bookings.meeting_platform / google_meet_url / client_timezone_offset
--     (scripts/002, 003) — declared in lib/types/appointments.ts but nothing
--     reads or writes them, so they would be dead columns.
--   course_access.id (scripts/090) — the live table is keyed on
--     (email, course_id) and no code asks for an id.
