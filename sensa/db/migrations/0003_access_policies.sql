-- Row-level security. The server runs member-data queries as the `authenticated`
-- role with request.jwt.claim.sub set to the signed-in user (see src/lib/db/index.ts),
-- so these policies apply to the application itself, not only to direct API access.
-- Staff tables have no policies for `authenticated`: they are reachable only through
-- server code that checks roles first.

create or replace function public.has_premium(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = uid and s.status in ('active', 'trialing', 'past_due')
      and (s.current_period_end is null or s.current_period_end > now())
  )
$$;

create or replace function public.is_live_lesson(l public.lessons) returns boolean
language sql stable as $$ select l.published_version is not null and l.status <> 'archived' $$;

-- Enable RLS everywhere.
do $$
declare t record;
begin
  for t in select schemaname, tablename from pg_tables where schemaname in ('public', 'private_health') loop
    execute format('alter table %I.%I enable row level security', t.schemaname, t.tablename);
  end loop;
end $$;

grant usage on schema public to anon, authenticated;
grant usage on schema private_health to authenticated;

-- Own-row tables -----------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (display_name, locale, onboarding_completed_at) on public.profiles to authenticated;
create policy profiles_own on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_own_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

grant select on public.user_roles to authenticated;
create policy roles_own on public.user_roles for select to authenticated using (user_id = auth.uid());

grant select, insert on public.consent_records to authenticated;
create policy consent_own_select on public.consent_records for select to authenticated using (user_id = auth.uid());
create policy consent_own_insert on public.consent_records for insert to authenticated with check (user_id = auth.uid());

grant select, insert, update on public.user_preferences to authenticated;
create policy prefs_own on public.user_preferences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.progress_records, public.saved_lessons, public.routines to authenticated;
create policy progress_own on public.progress_records for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy saved_own on public.saved_lessons for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy routines_own on public.routines for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.routine_items to authenticated;
create policy routine_items_own on public.routine_items for all to authenticated
  using (exists (select 1 from public.routines r where r.id = routine_id and r.user_id = auth.uid()))
  with check (exists (select 1 from public.routines r where r.id = routine_id and r.user_id = auth.uid()));

grant select on public.subscriptions to authenticated;
create policy subs_own on public.subscriptions for select to authenticated using (user_id = auth.uid());

-- Invitations are created, accepted and revoked only by server code; members can read their own.
grant select on public.partner_invitations to authenticated;
create policy invites_inviter on public.partner_invitations for select to authenticated using (inviter_id = auth.uid());
-- The partner sees only that an invitation exists for them, never the inviter's data.
create policy invites_partner_view on public.partner_invitations for select to authenticated
  using (partner_user_id = auth.uid());

grant select, insert on public.support_requests to authenticated;
create policy support_own on public.support_requests for select to authenticated using (user_id = auth.uid());
create policy support_insert on public.support_requests for insert to authenticated with check (user_id = auth.uid());

grant insert on public.content_reports to authenticated;
create policy reports_insert on public.content_reports for insert to authenticated with check (reporter_id = auth.uid());

-- Private health: owner only. No staff role, expert, partner or admin policy exists.
grant select, insert, update, delete on all tables in schema private_health to authenticated;
create policy onboarding_own on private_health.onboarding_responses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy checkins_own on private_health.checkins for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy bodymap_own on private_health.body_map_entries for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Public catalogue -----------------------------------------------------------
grant select on public.collections, public.programs, public.program_modules, public.program_module_lessons,
  public.subscription_plans, public.feature_flags to anon, authenticated;
create policy collections_read on public.collections for select to anon, authenticated using (true);
create policy programs_read on public.programs for select to anon, authenticated using (true);
create policy modules_read on public.program_modules for select to anon, authenticated using (true);
create policy module_lessons_read on public.program_module_lessons for select to anon, authenticated using (true);
create policy plans_read on public.subscription_plans for select to anon, authenticated using (active);
create policy flags_read on public.feature_flags for select to anon, authenticated using (true);

grant select on public.experts, public.expert_credentials to anon, authenticated;
create policy experts_read on public.experts for select to anon, authenticated using (published);
create policy credentials_read on public.expert_credentials for select to anon, authenticated
  using (exists (select 1 from public.experts e where e.id = expert_id and e.published));

grant select on public.lessons to anon, authenticated;
create policy lessons_live on public.lessons for select to anon, authenticated using (public.is_live_lesson(lessons));

-- Only the live version's text is readable, and premium text only with an entitlement.
grant select on public.lesson_versions, public.content_references, public.lesson_prerequisites to anon, authenticated;
create policy versions_live on public.lesson_versions for select to anon, authenticated using (
  exists (select 1 from public.lessons l
          where l.id = lesson_id and public.is_live_lesson(l) and l.published_version = version
            and (l.access_tier = 'free' or public.has_premium(auth.uid())))
);
create policy references_live on public.content_references for select to anon, authenticated using (
  exists (select 1 from public.lessons l where l.id = lesson_id and public.is_live_lesson(l) and l.published_version = version)
);
create policy prereq_read on public.lesson_prerequisites for select to anon, authenticated using (true);
