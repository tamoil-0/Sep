create table public.seedpath_payment (
  id boolean primary key default true check (id),
  phone text not null check (phone ~ '^9[0-9]{8}$'),
  holder text not null check (length(trim(holder)) between 1 and 120)
);
alter table public.seedpath_payment enable row level security;
revoke all on public.seedpath_payment from public, anon, authenticated;
grant select on public.seedpath_payment to anon, authenticated;
grant insert, update on public.seedpath_payment to authenticated;
create policy seedpath_payment_public on public.seedpath_payment for select using (true);
create policy seedpath_payment_insert on public.seedpath_payment for insert
  to authenticated with check ((select public.is_admin()));
create policy seedpath_payment_update on public.seedpath_payment for update
  to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
