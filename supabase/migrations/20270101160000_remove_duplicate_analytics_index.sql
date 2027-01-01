-- Remove the duplicate analytics timestamp index.
-- Keep one_analytics_events_created_at_idx; both indexes had the exact same
-- btree (created_at DESC) definition and neither had recorded scans.
DROP INDEX IF EXISTS public.one_analytics_events_created_idx;
