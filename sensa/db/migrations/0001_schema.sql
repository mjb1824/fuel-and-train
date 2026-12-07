-- SENSA core schema.
-- Optional health-related data lives in the separate `private_health` schema,
-- apart from account, billing and marketing data.


-- ---------------------------------------------------------------- enums
create type public.app_role as enum (
  'super_admin', 'content_editor', 'clinical_reviewer', 'expert_contributor',
  'customer_support', 'member', 'free_user', 'partner'
);

create type public.workflow_status as enum (
  'draft', 'in_review', 'revision', 'approved', 'published', 'archived'
);

create type public.content_format as enum (
  'expert_lecture', 'short_video', 'guided_audio', 'exercise_demo', 'article',
  'interactive_illustration', 'reflection', 'expert_interview', 'faq', 'masterclass'
);

create type public.review_decision as enum ('approved', 'changes_requested', 'rejected');

-- ---------------------------------------------------------------- accounts
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  locale text not null default 'en',
  age_confirmed_at timestamptz,
  onboarding_completed_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Append-only record of consent given or withdrawn.
create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  consent_type text not null check (consent_type in
    ('terms', 'privacy', 'adult_confirmation', 'health_data', 'marketing_email', 'product_email', 'partner_share')),
  granted boolean not null,
  policy_version text not null,
  created_at timestamptz not null default now()
);
create index on public.consent_records (user_id, consent_type, created_at desc);

-- Non-health preferences only (format, time, notifications).
create table public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  learning_prefs text[] not null default '{}',
  time_pref text,
  discreet_notifications boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- private health data
create schema private_health;

-- Onboarding goals and experience (explicit interests). Requires health_data consent.
create table private_health.onboarding_responses (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  goals text[] not null default '{}',
  experience text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- Optional self-reported reflections. Every field is optional.
create table private_health.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  wellbeing smallint check (wellbeing between 1 and 5),
  comfort smallint check (comfort between 1 and 5),
  confidence smallint check (confidence between 1 and 5),
  stress smallint check (stress between 1 and 5),
  familiarity smallint check (familiarity between 1 and 5),
  note text check (char_length(note) <= 2000),
  created_at timestamptz not null default now()
);
create index on private_health.checkins (user_id, created_at desc);

-- Phase 3, behind the body_map flag. Not used by the MVP UI.
create table private_health.body_map_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  region text not null,
  sensation text not null check (sensation in ('comfortable', 'neutral', 'sensitive', 'uncomfortable')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- experts
create table public.experts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  is_placeholder boolean not null default true,
  title text not null,
  specialty text not null,
  country text,
  bio text not null default '',
  website text,
  photo_url text,
  publications jsonb not null default '[]',
  disclosures text not null default '',
  profile_user_id uuid references public.profiles(id) on delete set null,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.expert_credentials (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null references public.experts(id) on delete cascade,
  label text not null,
  issuer text,
  verified boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- content
create table public.collections (
  id text primary key,
  title text not null,
  description text not null,
  theme text not null default 'lavender',
  audience text not null default 'member' check (audience in ('member', 'partner')),
  sort_order int not null default 0
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  channel text not null default 'library' check (channel in ('library', 'journal')),
  collection_id text references public.collections(id) on delete set null,
  format public.content_format not null,
  duration_min int not null default 5 check (duration_min between 1 and 240),
  expert_id uuid references public.experts(id) on delete set null,
  difficulty text not null default 'foundational' check (difficulty in ('gentle', 'foundational', 'intermediate')),
  access_tier text not null default 'premium' check (access_tier in ('free', 'premium')),
  is_gentle boolean not null default false,
  partner_visible boolean not null default false,
  requires_clinical_review boolean not null default true,
  risk_categories text[] not null default '{}',
  intended_audience text not null default 'Adult women seeking general education',
  topic text,
  tags text[] not null default '{}',
  is_placeholder boolean not null default true,
  status public.workflow_status not null default 'draft',
  current_version int not null default 1,
  published_version int,
  author_id uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  last_reviewed_at timestamptz,
  next_review_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Health content touching diagnosis, psychology, internal techniques, dilators,
  -- rehabilitation or symptom management can never skip clinical review.
  constraint risk_requires_review check (cardinality(risk_categories) = 0 or requires_clinical_review),
  constraint published_version_valid check (published_version is null or published_version <= current_version)
);
create index on public.lessons (collection_id);
create index on public.lessons (status);

create table public.lesson_versions (
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  version int not null,
  title text not null,
  summary text not null,
  objectives text[] not null default '{}',
  precautions text[] not null default '{}',
  prerequisites text[] not null default '{}',
  takeaways text[] not null default '{}',
  body text not null default '',
  transcript text not null default '',
  chapters jsonb not null default '[]',
  change_note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (lesson_id, version)
);

create table public.content_references (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  version int not null,
  citation text not null,
  url text,
  doi text,
  verified boolean not null default false,
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.lesson_prerequisites (
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  requires_lesson_id uuid not null references public.lessons(id) on delete cascade,
  primary key (lesson_id, requires_lesson_id),
  check (lesson_id <> requires_lesson_id)
);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons(id) on delete cascade,
  kind text not null check (kind in ('video', 'audio', 'image')),
  provider text not null default 'placeholder',
  provider_asset_id text,
  duration_sec int,
  captions_available boolean not null default false,
  is_placeholder boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.review_assignments (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  status text not null default 'open' check (status in ('open', 'done', 'withdrawn')),
  created_at timestamptz not null default now()
);

create table public.clinical_reviews (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  version int not null,
  reviewer_id uuid not null references public.profiles(id),
  decision public.review_decision not null,
  notes text not null default '',
  scope_confirmed boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.clinical_reviews (lesson_id, version);

create table public.programs (
  id text primary key,
  title text not null,
  description text not null,
  is_flagship boolean not null default false
);

create table public.program_modules (
  id uuid primary key default gen_random_uuid(),
  program_id text not null references public.programs(id) on delete cascade,
  week int not null,
  title text not null,
  summary text not null,
  reflection_prompt text,
  unique (program_id, week)
);

create table public.program_module_lessons (
  module_id uuid not null references public.program_modules(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  role text not null default 'supporting' check (role in ('main', 'supporting', 'activity', 'audio', 'reading')),
  sort_order int not null default 0,
  primary key (module_id, lesson_id)
);

-- Translations are stored apart from source versions and need their own review.
create table public.translations (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  source_version int,
  locale text not null,
  field text not null,
  value text not null,
  machine_translated boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'reviewed', 'published')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (entity_type, entity_id, source_version, locale, field)
);

-- ---------------------------------------------------------------- billing
create table public.subscription_plans (
  id text primary key,
  name text not null,
  interval text not null check (interval in ('year', 'month', 'none')),
  amount_minor int not null check (amount_minor >= 0),
  currency text not null default 'eur',
  active boolean not null default true,
  founding boolean not null default false,
  renews_at_minor int,
  description text not null,
  features text[] not null default '{}',
  stripe_price_id text,
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  constraint founding_discloses_renewal check (not founding or renews_at_minor is not null)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id text references public.subscription_plans(id),
  status text not null check (status in ('incomplete', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'expired')),
  provider text not null check (provider in ('stripe', 'manual_grant')),
  stripe_customer_id text,
  stripe_subscription_id text unique,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.subscriptions (user_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  stripe_invoice_id text unique,
  amount_minor int not null,
  currency text not null,
  status text not null,
  created_at timestamptz not null default now()
);

create table public.stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- learning activity
create table public.progress_records (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  status text not null default 'started' check (status in ('started', 'viewed')),
  position_sec int not null default 0 check (position_sec >= 0),
  seconds_spent int not null default 0 check (seconds_spent >= 0),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.saved_lessons (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  time_of_day text not null default 'any' check (time_of_day in ('morning', 'afternoon', 'evening', 'any')),
  created_at timestamptz not null default now()
);

create table public.routine_items (
  routine_id uuid not null references public.routines(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  sort_order int not null default 0,
  primary key (routine_id, lesson_id)
);

-- ---------------------------------------------------------------- partners
create table public.partner_invitations (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_email text not null,
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  partner_user_id uuid references public.profiles(id) on delete set null,
  share_display_name boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  revoked_at timestamptz
);

-- ---------------------------------------------------------------- operations
create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  email text not null,
  topic text not null,
  message text not null check (char_length(message) <= 5000),
  status text not null default 'open' check (status in ('open', 'in_progress', 'closed')),
  created_at timestamptz not null default now()
);

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text not null check (reason in ('inaccurate', 'outdated', 'unsafe', 'accessibility', 'other')),
  details text not null default '' check (char_length(details) <= 3000),
  status text not null default 'open' check (status in ('open', 'triaged', 'resolved', 'dismissed')),
  resolution text,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.audit_logs (created_at desc);

create table public.feature_flags (
  key text primary key,
  enabled boolean not null default false,
  description text not null default '',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('export', 'delete', 'withdraw_health_consent')),
  status text not null default 'completed' check (status in ('open', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.email_templates (
  key text primary key,
  subject text not null,
  body text not null,
  updated_at timestamptz not null default now()
);

create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  template_key text not null,
  subject text not null,
  body text not null,
  provider text not null default 'dev-outbox',
  provider_id text,
  created_at timestamptz not null default now()
);

-- First-party, anonymous, aggregate-only analytics. No user ids, no symptom data,
-- no lesson ids for health content; see src/lib/analytics.ts for the allowlist.
create table public.analytics_daily (
  day date not null default current_date,
  event text not null,
  dimension text not null default '',
  count int not null default 0,
  primary key (day, event, dimension)
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  usefulness smallint check (usefulness between 1 and 5),
  accessibility smallint check (accessibility between 1 and 5),
  comment text check (char_length(comment) <= 2000),
  created_at timestamptz not null default now()
);

create table public.schema_meta (key text primary key, value text not null);
