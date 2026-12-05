-- Proposal (5 Dec 2026): a light "has it changed?" check for sync.
-- The app polls the cloud every 8 seconds while it is open. Until now each poll downloaded the
-- whole document (get_trackr_data). With this function it first asks only when the row last
-- changed (a timestamp) and downloads the document only when that moved. The app keeps working
-- without it (it falls back to the full download), so running this is optional.
-- Same text as in Settings → Supabase Sync → setup SQL. Safe to run more than once.
create or replace function get_trackr_updated_at(secret text)
returns timestamptz
language sql
security definer
set search_path = public, extensions
as $$
  select updated_at from trackr_data where id = encode(digest(secret, 'sha256'), 'hex');
$$;

grant execute on function get_trackr_updated_at(text) to anon;
