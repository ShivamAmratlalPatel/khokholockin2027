revoke all on public.achievements from anon, authenticated;
grant select (id, code, name, description, badge_group, icon, target, sort_order) on public.achievements to anon, authenticated;

revoke all on public.participant_achievements from anon, authenticated;
grant select (participant_id, achievement_id, earned_on) on public.participant_achievements to anon, authenticated;