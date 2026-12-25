-- Innovate Academy — Esquema completo v3 (Manual de desarrollo web v3, apartado 20)
-- Ejecutar en el SQL Editor de Supabase. Respeta tablas existentes (`cursos`, `programas`, etc.)
-- y añade el modelo relacional completo para cursos, cohortes, matrículas, pagos,
-- aceptaciones legales, tutores, desistimientos, lista de espera, candidaturas,
-- cola de correo, eventos de webhook, soporte, mensajería moderada y auditoría.

create extension if not exists pgcrypto;

-- 1. Perfiles de usuario (mínimos)
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  internal_user_id text unique not null,
  email text unique not null,
  name text not null,
  status text not null default 'activo' check (status in ('activo', 'suspendido', 'baja')),
  country text default 'ES',
  locale text not null default 'es',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_email on profiles(email);

-- 2. Roles y RBAC
create table if not exists user_roles (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null check (role in ('direccion', 'administracion', 'profesor', 'soporte', 'marketing', 'desarrollo')),
  scope text default 'global',
  granted_by text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists idx_user_roles_email on user_roles(email);

-- 3. Catálogo de cursos (fuente única)
create table if not exists courses (
  id bigserial primary key,
  slug text unique not null,
  title text not null,
  short_description text not null,
  long_description text not null,
  area text not null,
  level text not null,
  requirements text not null default 'Ordenador y conexión a internet.',
  objectives text not null default '',
  syllabus jsonb not null default '[]'::jsonb,
  duration_months integer not null default 2,
  duration_label text not null default '2 meses',
  modality text not null default 'En directo por Google Meet',
  tools jsonb not null default '[]'::jsonb,
  deliverables jsonb not null default '["Proyecto final", "Certificado propio de Innovate Academy (no oficial)"]'::jsonb,
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'EUR',
  tax_rate_bps integer not null default 2100,
  tax_included boolean not null default true,
  status text not null default 'publicado' check (status in ('borrador', 'publicado', 'archivado')),
  image_url text,
  seo_title text,
  seo_description text,
  published_at timestamptz default now(),
  content_version integer not null default 1,
  sort_order integer not null default 0,
  is_pack boolean not null default false,
  pack_course_slugs jsonb not null default '[]'::jsonb,
  pack_discount_pct integer not null default 15
);

-- 4. Cohortes (ediciones concretas separadas de Course)
create table if not exists cohorts (
  id uuid primary key default gen_random_uuid(),
  course_id bigint not null references courses(id) on delete restrict,
  internal_name text not null,
  start_date timestamptz not null,
  end_date timestamptz not null,
  timezone text not null default 'Europe/Madrid',
  schedule_text text not null,
  total_sessions integer not null check (total_sessions > 0),
  sessions_delivered integer not null default 0 check (sessions_delivered >= 0),
  max_capacity integer not null default 15 check (max_capacity > 0),
  min_students integer not null default 4 check (min_students >= 0),
  seats_reserved integer not null default 0 check (seats_reserved >= 0),
  seats_confirmed integer not null default 0 check (seats_confirmed >= 0),
  teacher_email text,
  teacher_name text,
  status text not null default 'abierta' check (status in ('borrador', 'programada', 'abierta', 'completa', 'cerrada', 'en_curso', 'finalizada', 'cancelada')),
  meet_link text,
  calendar_event_id text,
  classroom_url text,
  final_price_cents integer not null check (final_price_cents >= 0),
  enrollment_close_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cohorts_course_status on cohorts(course_id, status);

-- 5. Documentos legales versionados
create table if not exists legal_documents (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  version text not null,
  published_at timestamptz not null default now(),
  content_hash text not null,
  unique (slug, version)
);

-- 6. Matrículas
create table if not exists enrollments (
  id uuid primary key default gen_random_uuid(),
  reference_code text unique not null,
  user_id text not null,
  cohort_id uuid not null references cohorts(id) on delete restrict,
  course_id bigint not null references courses(id) on delete restrict,
  pack_group_id uuid,
  student_name text not null,
  student_email text not null,
  country text not null default 'ES',
  locale text not null default 'es',
  prior_level text,
  has_computer_and_internet boolean not null default true,
  learning_goal text,
  prior_knowledge text,
  schedule_availability text,
  previous_project_url text,
  age_bracket text not null check (age_bracket in ('adulto', '14_17', 'menor_14')),
  start_consent boolean not null default false,
  hold_until timestamptz,
  withdrawn_at timestamptz,
  status text not null default 'PENDIENTE_PAGO' check (status in ('PENDIENTE_PAGO', 'ACTIVA', 'CADUCADA', 'BAJA', 'CANCELADA')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enrollments_email on enrollments(student_email);
create index if not exists idx_enrollments_cohort_status on enrollments(cohort_id, status);
create unique index if not exists uq_active_enrollment_per_user_cohort
  on enrollments(student_email, cohort_id)
  where status in ('PENDIENTE_PAGO', 'ACTIVA');

-- 7. Pagos (separado de matrícula y factura)
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references enrollments(id) on delete restrict,
  stripe_session_id text unique,
  stripe_payment_intent_id text unique,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'EUR',
  fee_cents integer default 0,
  status text not null default 'CREADO' check (status in (
    'CREADO', 'PENDIENTE', 'PAGADO', 'FALLIDO', 'CANCELADO',
    'PARCIALMENTE_REEMBOLSADO', 'REEMBOLSADO', 'DISPUTADO', 'REVISION_MANUAL'
  )),
  paid_at timestamptz,
  refunded_cents integer not null default 0,
  refund_reason text,
  billing_requested boolean not null default false,
  billing_name text,
  billing_country text,
  billing_address text,
  billing_tax_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_enrollment on payments(enrollment_id);

-- 8. Aceptaciones legales
create table if not exists legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid references enrollments(id) on delete restrict,
  application_id uuid,
  document_slug text not null,
  document_version text not null,
  accepted_at timestamptz not null default now(),
  accepted_by text not null check (accepted_by in ('alumno', 'tutor', 'candidato')),
  acceptor_email text not null,
  ip_hash text
);

-- 9. Tutores / Representantes legales (menores de 18)
create table if not exists guardians (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null unique references enrollments(id) on delete restrict,
  full_name text not null,
  email text not null,
  relation text not null check (relation in ('padre', 'madre', 'tutor')),
  legal_representative_declared boolean not null default true,
  verified_at timestamptz not null default now()
);

-- 10. Desistimientos y reembolsos
create table if not exists withdrawals (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null unique references enrollments(id) on delete restrict,
  requested_at timestamptz not null default now(),
  ack_sent_at timestamptz,
  reason text,
  refund_amount_cents integer not null check (refund_amount_cents >= 0),
  sessions_total integer not null,
  sessions_delivered integer not null,
  sessions_remaining integer not null,
  status text not null default 'pendiente' check (status in ('pendiente', 'aprobado', 'reembolsado', 'rechazado')),
  processed_by text,
  processed_at timestamptz,
  stripe_refund_id text
);

-- 11. Lista de espera
create table if not exists waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references cohorts(id) on delete restrict,
  course_id bigint not null references courses(id) on delete restrict,
  email text not null,
  name text not null,
  status text not null default 'esperando' check (status in ('esperando', 'avisado', 'convertido')),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (cohort_id, email)
);

-- 12. Consentimientos de marketing (separado de matrícula)
create table if not exists marketing_consents (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  origin text not null default 'matricula'
);

-- 13. Candidaturas de colaboradores (/postula/)
create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  user_id text,
  email text not null,
  full_name text not null,
  country text not null,
  timezone text not null,
  role text not null check (role in ('Administrador', 'Marketing', 'Profesor', 'Staff', 'Gestor')),
  weekly_availability text not null,
  start_date_from text not null,
  related_experience text not null,
  summary text not null,
  portfolio_url text,
  languages text not null,
  answers jsonb not null default '{}'::jsonb,
  status text not null default 'recibida' check (status in ('recibida', 'info_adicional', 'entrevista', 'aceptada', 'no_seleccionada')),
  reviewer_email text,
  privacy_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 14. Cola de correo y registros
create table if not exists email_outbox (
  id uuid primary key default gen_random_uuid(),
  unique_key text unique not null,
  template_key text not null,
  recipient_email text not null,
  subject text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pendiente' check (status in ('pendiente', 'enviado', 'fallido', 'rebotado', 'cancelado')),
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  provider_id text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists email_logs (
  id uuid primary key default gen_random_uuid(),
  outbox_id uuid references email_outbox(id) on delete set null,
  template_key text not null,
  recipient_email text not null,
  status text not null,
  provider_id text,
  detail text,
  created_at timestamptz not null default now()
);

-- 15. Deduplicación de webhooks de Stripe
create table if not exists webhook_events (
  id uuid primary key default gen_random_uuid(),
  stripe_event_id text unique not null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz not null default now()
);

-- 16. Facturas / documentos de pago
create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references payments(id) on delete restrict,
  provider_ref text,
  invoice_number text unique not null,
  status text not null default 'pendiente' check (status in ('pendiente', 'emitida', 'rectificada')),
  issued_at timestamptz,
  amount_cents integer not null,
  tax_cents integer not null default 0,
  currency text not null default 'EUR',
  private_file_key text
);

-- 17. Soporte y consultas
create table if not exists support_requests (
  id uuid primary key default gen_random_uuid(),
  ticket_code text unique not null,
  name text not null,
  email text not null,
  category text not null check (category in (
    'duda_curso', 'pago', 'reembolso_cancelacion', 'problema_tecnico', 'privacidad', 'reclamacion', 'otro'
  )),
  priority text not null default 'normal' check (priority in ('baja', 'normal', 'alta', 'urgente')),
  status text not null default 'abierto' check (status in ('abierto', 'en_progreso', 'resuelto', 'cerrado')),
  message text not null,
  assigned_to text,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 18. Mensajería web moderada por cohorte (sustituye WhatsApp para menores)
create table if not exists channel_messages (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references cohorts(id) on delete cascade,
  author_email text not null,
  author_name text not null,
  author_role text not null default 'alumno',
  body text not null,
  created_at timestamptz not null default now()
);

-- 19. Auditoría de acciones sensibles
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 20. Función transaccional con bloqueo para reservar plaza en cohorte
create or replace function reserve_cohort_seat(
  p_cohort_id uuid,
  p_hold_minutes integer default 30
)
returns table (
  ok boolean,
  error_code text,
  cohort_status text,
  seats_free integer,
  hold_until timestamptz
)
language plpgsql
as $$
declare
  v_cohort cohorts%rowtype;
  v_free integer;
  v_hold timestamptz;
begin
  -- Liberar primero reservas expiradas de esa cohorte
  update enrollments
     set status = 'CADUCADA',
         updated_at = now()
   where cohort_id = p_cohort_id
     and status = 'PENDIENTE_PAGO'
     and hold_until is not null
     and hold_until < now();

  -- Recalcular seats_reserved reales
  update cohorts
     set seats_reserved = (
       select count(*) from enrollments
        where cohort_id = p_cohort_id
          and status = 'PENDIENTE_PAGO'
          and (hold_until is null or hold_until >= now())
     ),
     updated_at = now()
   where id = p_cohort_id;

  select * into v_cohort
    from cohorts
   where id = p_cohort_id
     for update;

  if not found then
    return query select false, 'COHORT_NOT_FOUND', null::text, 0, null::timestamptz;
    return;
  end if;

  if v_cohort.status <> 'abierta' or v_cohort.start_date <= now() then
    return query select false, 'COHORT_CLOSED', v_cohort.status, 0, null::timestamptz;
    return;
  end if;

  v_free := v_cohort.max_capacity - v_cohort.seats_confirmed - v_cohort.seats_reserved;

  if v_free <= 0 then
    return query select false, 'COHORT_FULL', v_cohort.status, 0, null::timestamptz;
    return;
  end if;

  v_hold := now() + make_interval(mins => p_hold_minutes);

  update cohorts
     set seats_reserved = seats_reserved + 1,
         updated_at = now()
   where id = p_cohort_id;

  return query select true, null::text, v_cohort.status, v_free - 1, v_hold;
end;
$$;
