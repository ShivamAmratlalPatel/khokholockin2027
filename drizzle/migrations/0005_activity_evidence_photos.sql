alter table public.activities
  add column steps_evidence_path text,
  add column cardio_evidence_path text,
  add column lifts_evidence_path text;

revoke select (steps_evidence_path, cardio_evidence_path, lifts_evidence_path) on public.activities from anon, authenticated;

comment on column public.activities.steps_evidence_path is 'Private activity-evidence storage path for steps; readable only by the participant and organisers through server-signed URLs.';
comment on column public.activities.cardio_evidence_path is 'Private activity-evidence storage path for cardio; readable only by the participant and organisers through server-signed URLs.';
comment on column public.activities.lifts_evidence_path is 'Private activity-evidence storage path for lifting; readable only by the participant and organisers through server-signed URLs.';