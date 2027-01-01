-- Cache auth.jwt() once per statement in these RLS expressions.
-- This preserves the existing access rules while avoiding per-row JWT lookups.
ALTER POLICY one_analytics_events_admin_read
  ON public.one_analytics_events
  USING (((SELECT auth.jwt()) -> 'app_metadata' ->> 'analytics_admin') = 'true');

ALTER POLICY one_shared_spaces_insert
  ON public.one_shared_spaces
  WITH CHECK (
    ((SELECT auth.jwt()) ->> 'is_anonymous' IS DISTINCT FROM 'true')
    AND created_by = (SELECT auth.uid())
  );
