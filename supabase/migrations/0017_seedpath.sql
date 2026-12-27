-- Formularios públicos sin cuenta. Solo el servidor inserta tras validar los datos.
create table public.seedpath_registrations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('preinscripcion', 'inscripcion', 'mentor')),
  status text not null,
  full_name text not null,
  email text not null,
  phone text not null,
  consent_at timestamptz not null,
  is_minor boolean not null,
  guardian_name text,
  guardian_contact text,
  guardian_authorized_at timestamptz,
  profile text check (profile in ('secundaria', 'universitario', 'otro')),
  region text,
  career text,
  program text check (program in ('webinar', 'grupo', 'individual')),
  amount_cents integer generated always as (
    case program when 'webinar' then 2500 when 'grupo' then 6000 when 'individual' then 25000 end
  ) stored,
  method text check (method in ('yape', 'plin')),
  operation_code text,
  voucher_path text unique,
  profession text,
  experience_years smallint check (experience_years between 0 and 99),
  linkedin text,
  topic text,
  check (not is_minor or (
    nullif(trim(guardian_name), '') is not null and nullif(trim(guardian_contact), '') is not null
    and guardian_authorized_at is not null
  )),
  check (kind = 'mentor' or (profile is not null and region is not null and career is not null)),
  check (
    (kind = 'preinscripcion' and status = 'recibida')
    or (kind = 'mentor' and status in ('recibida', 'aprobada', 'rechazada')
        and profession is not null and experience_years is not null and topic is not null)
    or (kind = 'inscripcion' and status in ('pendiente de verificación', 'verificada', 'rechazada')
        and program is not null and method is not null and operation_code is not null
        and voucher_path is not null and voucher_path ~ '^registros/[0-9a-f-]{36}\.(jpg|png|pdf)$')
  )
);

-- Los índices evitan duplicados incluso entre instancias concurrentes.
create unique index seedpath_interest_once on public.seedpath_registrations (lower(email), lower(career))
  where kind = 'preinscripcion';
create unique index seedpath_mentor_once on public.seedpath_registrations (lower(email))
  where kind = 'mentor';
create unique index seedpath_payment_once on public.seedpath_registrations (method, upper(operation_code))
  where kind = 'inscripcion';
create index seedpath_recent on public.seedpath_registrations (created_at desc, id desc);

alter table public.seedpath_registrations enable row level security;
revoke all on public.seedpath_registrations from public, anon, authenticated;
grant select on public.seedpath_registrations to authenticated;
grant all on public.seedpath_registrations to service_role;
create policy seedpath_admin_read on public.seedpath_registrations
  for select to authenticated using ((select public.is_admin()));

-- Agrega antes de paginar y conserva las políticas del usuario que consulta.
create view public.seedpath_career_counts with (security_invoker = true) as
  select min(career) as career, count(*) as total
  from public.seedpath_registrations where kind = 'preinscripcion'
  group by lower(career);
revoke all on public.seedpath_career_counts from public, anon, authenticated;
grant select on public.seedpath_career_counts to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('seedpath-vouchers', 'seedpath-vouchers', false, 5242880,
        array['image/jpeg', 'image/png', 'application/pdf']);

create policy seedpath_vouchers_admin_read on storage.objects
  for select to authenticated using (
    bucket_id = 'seedpath-vouchers' and (storage.foldername(name))[1] = 'registros'
    and (select public.is_admin())
  );
