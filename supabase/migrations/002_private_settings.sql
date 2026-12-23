begin;
drop policy if exists catalogue_read on public.cja_records;
create policy catalogue_read on public.cja_records for select to anon,authenticated using(kind<>'settings' and status='published' and not demo);
drop policy if exists staff_catalogue_read on public.cja_records;
create policy staff_catalogue_read on public.cja_records for select to authenticated using(public.cja_role()='owner' or (kind<>'settings' and public.cja_role()='editor'));
create or replace function public.cja_public_settings() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare cfg jsonb;
begin
 select payload->'contact' into cfg from public.cja_records where kind='settings' and id='agency' and status='published' and not demo;
 cfg:=coalesce(cfg,'{}'::jsonb);
 if not coalesce((cfg->>'proofApproved')::boolean,false) then cfg:=cfg-'proofText';end if;
 if not coalesce((cfg->>'ownerApproved')::boolean,false) then cfg:=cfg-'owner';end if;
 if not coalesce((cfg->>'historyApproved')::boolean,false) then cfg:=cfg-'startYear';end if;
 return cfg;
end $$;
revoke all on function public.cja_public_settings() from public;
grant execute on function public.cja_public_settings() to anon,authenticated;
create table if not exists public.cja_verifications(id text primary key,record_reference text not null,updated_at timestamptz not null default now());
alter table public.cja_verifications enable row level security;
drop policy if exists owner_verifications on public.cja_verifications;
create policy owner_verifications on public.cja_verifications for all to authenticated using(public.cja_role()='owner') with check(public.cja_role()='owner');
grant select,insert,update on public.cja_verifications to authenticated;
create or replace function public.cja_proof_check() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.kind='settings' and coalesce((new.payload->'contact'->>'proofApproved')::boolean,false) and not exists(select 1 from public.cja_verifications where id='customers' and length(trim(record_reference))>0) then raise exception 'Record the supporting customer evidence reference first'; end if;
 return new;end $$;
drop trigger if exists cja_proof_check on public.cja_records;
create trigger cja_proof_check before insert or update on public.cja_records for each row execute function public.cja_proof_check();
commit;
