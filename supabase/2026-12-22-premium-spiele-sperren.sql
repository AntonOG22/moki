-- Premium-Spiele: die Startdatei liegt nur hier in der Datenbank und wird nur an Konten mit Premium (oder Admins) herausgegeben.
-- free_from: ab diesem Tag (deutsche Zeit, Uhr des Servers) fuer alle, leer = immer nur Premium. Neue Spiele hier eintragen, nicht ins oeffentliche Repo legen.
create table if not exists public.moki_launcher (id text primary key, html text not null, free_from date, updated timestamptz not null default now());
alter table public.moki_launcher enable row level security;
revoke all on public.moki_launcher from anon, authenticated;
create or replace function public.moki_launch(p_token text, p_id text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare l public.moki_launcher%rowtype; a uuid; ok boolean := false;
begin
  select * into l from public.moki_launcher where id = lower(btrim(coalesce(p_id, '')));
  if not found then return jsonb_build_object('err', 'none'); end if;
  if l.free_from is not null and l.free_from <= (now() at time zone 'Europe/Berlin')::date then return jsonb_build_object('ok', true, 'html', l.html); end if;
  a := public.moki_acc_of(p_token);
  if a is null then return jsonb_build_object('err', case when p_token is null then 'prem' else 'session' end); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  select m.premium or a = any(coalesce((select admin_ids from public.moki_acc_cfg where id = 1), '{}')) into ok from public.moki_acc m where m.id = a;
  if not coalesce(ok, false) then return jsonb_build_object('err', 'prem'); end if;
  return jsonb_build_object('ok', true, 'html', l.html);
end $$;
