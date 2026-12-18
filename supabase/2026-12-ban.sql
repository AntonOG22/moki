-- Moki: Konten sperren (Admin-Panel). Einmal im Supabase SQL-Editor des Moki-Projekts ausfuehren.
create table if not exists public.moki_acc_ban (
  id uuid primary key default gen_random_uuid(),
  acc uuid not null references public.moki_acc(id) on delete cascade,
  reason text not null default '',
  secs bigint,                       -- Dauer in Sekunden, null = dauerhaft
  created timestamptz not null default now(),
  started timestamptz,               -- null = Sperre wartet auf den naechsten Besuch der Seite
  until timestamptz,                 -- null = dauerhaft
  lifted timestamptz                 -- gesetzt = aufgehoben
);
create index if not exists moki_acc_ban_acc_idx on public.moki_acc_ban (acc);
alter table public.moki_acc_ban enable row level security;   -- keine Policies: nur ueber die Funktionen unten

-- Fuer die Seite: Status der Sperre. p_boot = true beim Laden der Seite: dann startet auch eine "beim naechsten Besuch"-Sperre.
create or replace function public.moki_ban_status(p_token text, p_boot boolean default false)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a uuid := public.moki_acc_of(p_token); b public.moki_acc_ban%rowtype;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if p_boot then
    update public.moki_acc_ban set started = now(), until = case when secs is null then null else now() + secs * interval '1 second' end
    where acc = a and lifted is null and started is null;
  end if;
  select * into b from public.moki_acc_ban
    where acc = a and lifted is null and started is not null and (until is null or until > now())
    order by started desc limit 1;
  if not found then return jsonb_build_object('ok', true, 'ban', false); end if;
  return jsonb_build_object('ok', true, 'ban', true, 'reason', b.reason,
    'until', case when b.until is null then null else (extract(epoch from b.until) * 1000)::bigint end,
    'now', (extract(epoch from now()) * 1000)::bigint);
end $f$;

create or replace function public.moki_admin_ban_acc(p_admin text, p_name text, p_reason text, p_secs bigint, p_now boolean)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a public.moki_acc%rowtype;
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  select * into a from public.moki_acc where name_l = lower(btrim(coalesce(p_name, '')));
  if not found then return jsonb_build_object('ok', false, 'err', 'name'); end if;
  if a.name_l = 'anton' or a.dev then return jsonb_build_object('ok', false, 'err', 'protected'); end if;
  update public.moki_acc_ban set lifted = now() where acc = a.id and lifted is null;
  insert into public.moki_acc_ban (acc, reason, secs, started, until)
  values (a.id, left(btrim(coalesce(p_reason, '')), 300), p_secs,
          case when p_now then now() else null end,
          case when p_now and p_secs is not null then now() + p_secs * interval '1 second' else null end);
  return jsonb_build_object('ok', true);
end $f$;

create or replace function public.moki_admin_unban_acc(p_admin text, p_name text)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare n int;
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  update public.moki_acc_ban set lifted = now()
    where lifted is null and acc in (select id from public.moki_acc where name_l = lower(btrim(coalesce(p_name, ''))));
  get diagnostics n = row_count;
  return jsonb_build_object('ok', n > 0);
end $f$;

create or replace function public.moki_admin_ban_list(p_admin text)
returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'accounts', coalesce((select jsonb_agg(name order by name_l) from (select name, name_l from public.moki_acc order by name_l limit 2000) x), '[]'::jsonb),
    'bans', coalesce((select jsonb_agg(jsonb_build_object('name', a.name, 'reason', b.reason, 'secs', b.secs, 'created', b.created, 'started', b.started, 'until', b.until) order by b.created desc)
      from public.moki_acc_ban b join public.moki_acc a on a.id = b.acc
      where b.lifted is null and (b.started is null or b.until is null or b.until > now())), '[]'::jsonb));
end $f$;
