-- Clinical content governance enforced inside the database, so no code path
-- (admin UI, script, SQL console) can publish unapproved health content.

create or replace function public.enforce_publish_guard() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.published_version is not null or new.status in ('approved', 'published') then
      raise exception 'New content must start as a draft' using errcode = 'check_violation';
    end if;
    return new;
  end if;

  -- A new working version always goes back through review.
  if new.current_version > old.current_version and new.status in ('approved', 'published') then
    new.status := 'draft';
  end if;

  -- Approval of health content requires an approving clinical review of this exact version.
  if new.status = 'approved' and old.status <> 'approved' and new.requires_clinical_review then
    if not exists (
      select 1 from public.clinical_reviews r
      where r.lesson_id = new.id and r.version = new.current_version
        and r.decision = 'approved' and r.scope_confirmed
        and r.created_at >= (select v.created_at from public.lesson_versions v
                             where v.lesson_id = new.id and v.version = new.current_version)
    ) then
      raise exception 'Cannot approve: no approving clinical review for version %', new.current_version
        using errcode = 'check_violation';
    end if;
  end if;

  -- Publishing: only an approved working version can become the live version.
  if new.published_version is distinct from old.published_version and new.published_version is not null then
    if old.status <> 'approved' then
      raise exception 'Only approved content can be published (status was %)', old.status
        using errcode = 'check_violation';
    end if;
    if new.published_version <> new.current_version then
      raise exception 'Only the current approved version can be published' using errcode = 'check_violation';
    end if;
    if new.requires_clinical_review and not exists (
      select 1 from public.clinical_reviews r
      where r.lesson_id = new.id and r.version = new.published_version and r.decision = 'approved' and r.scope_confirmed
    ) then
      raise exception 'Cannot publish health content without clinical approval' using errcode = 'check_violation';
    end if;
  end if;

  if new.status = 'published' and new.published_version is distinct from new.current_version then
    raise exception 'Published status means the current version is live; use the publish action'
      using errcode = 'check_violation';
  end if;

  -- Clinical review requirement can only be relaxed for content with no risk categories,
  -- and never while that content is live.
  if old.requires_clinical_review and not new.requires_clinical_review and new.published_version is not null then
    raise exception 'Cannot remove the clinical review requirement from live content' using errcode = 'check_violation';
  end if;

  new.updated_at := now();
  return new;
end $$;

create trigger lessons_publish_guard
  before insert or update on public.lessons
  for each row execute function public.enforce_publish_guard();

-- Lesson versions are immutable once written (edits create a new version).
create or replace function public.forbid_version_update() returns trigger
language plpgsql as $$
begin
  raise exception 'Lesson versions are immutable; create a new version instead' using errcode = 'check_violation';
end $$;

create trigger lesson_versions_immutable
  before update on public.lesson_versions
  for each row execute function public.forbid_version_update();

-- A reviewer cannot approve content they authored.
create or replace function public.forbid_self_review() returns trigger
language plpgsql as $$
begin
  if exists (select 1 from public.lesson_versions v
             where v.lesson_id = new.lesson_id and v.version = new.version and v.created_by = new.reviewer_id) then
    raise exception 'Reviewers cannot review a version they wrote' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.user_roles ur where ur.user_id = new.reviewer_id and ur.role = 'clinical_reviewer') then
    raise exception 'Only clinical reviewers can record clinical reviews' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger clinical_reviews_guard
  before insert on public.clinical_reviews
  for each row execute function public.forbid_self_review();

-- Audit logs are append-only. The only permitted change is removing the actor link
-- when that person's account is deleted (on delete set null).
create or replace function public.forbid_audit_change() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.actor_id is null and old.actor_id is not null
     and (new.action, new.target_type, new.target_id, new.meta::text, new.created_at)
         is not distinct from (old.action, old.target_type, old.target_id, old.meta::text, old.created_at) then
    return new;
  end if;
  raise exception 'Audit log entries cannot be changed' using errcode = 'check_violation';
end $$;

create trigger audit_logs_append_only
  before update or delete on public.audit_logs
  for each row execute function public.forbid_audit_change();

-- Profile row for every new auth user (Supabase Auth or local demo auth).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
