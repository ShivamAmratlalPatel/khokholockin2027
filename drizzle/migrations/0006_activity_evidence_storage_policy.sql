create policy "Server manages activity evidence"
on storage.objects
for all
to service_role
using (bucket_id = 'activity-evidence')
with check (bucket_id = 'activity-evidence');