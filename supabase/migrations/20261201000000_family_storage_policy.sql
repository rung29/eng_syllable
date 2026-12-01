begin;

update storage.buckets
set public = false
where id = 'eng_syllable' and public;

-- A restrictive rule also blocks broadly scoped permissive policies on this prefix.
create policy "eng_syllable_family_server_only"
on storage.objects
as restrictive
for all
to anon, authenticated
using (bucket_id <> 'eng_syllable' or name not like 'family-sync-v1/%')
with check (bucket_id <> 'eng_syllable' or name not like 'family-sync-v1/%');

commit;
