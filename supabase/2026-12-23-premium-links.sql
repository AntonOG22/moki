-- Premium auf Zeit und Premium Basic, einloesbar ueber Einmal-Links (/#/p/CODE), die nur das Admin-Panel erzeugen kann.
-- premium = true und prem_until = null: fuer immer (Kauf wie bisher). prem_until gesetzt: laeuft ab. basic_until: Premium Basic.
alter table public.moki_acc add column if not exists prem_until timestamptz, add column if not exists basic_until timestamptz;
create table if not exists public.moki_prem_link (
  code text primary key, tier text not null check (tier in ('basic', 'premium')), n int not null check (n between 1 and 999), unit text not null check (unit in ('day', 'week', 'month', 'year')),
  note text not null default '', created timestamptz not null default now(), expires timestamptz, revoked boolean not null default false,
  acc uuid references public.moki_acc(id) on delete set null, name text, claimed_at timestamptz, until timestamptz);
alter table public.moki_prem_link enable row level security; revoke all on public.moki_prem_link from anon, authenticated;

create or replace function public.moki_dur(p_n int, p_unit text) returns interval language sql immutable set search_path to '' as $$
  select case p_unit when 'day' then make_interval(days => p_n) when 'week' then make_interval(weeks => p_n) when 'month' then make_interval(months => p_n) else make_interval(years => p_n) end $$;
create or replace function public.moki_link_state(l public.moki_prem_link) returns text language sql stable set search_path to '' as $$
  select case when l.claimed_at is not null then 'used' when l.revoked then 'revoked' when l.expires is not null and l.expires <= now() then 'expired' else 'open' end $$;

-- Abgelaufenes Premium abschalten (jede Minute, dazu bei jeder Anmeldung des Kontos)
create or replace function public.moki_prem_tick() returns void language sql security definer set search_path to '' as $$
  update public.moki_acc set premium = false, prem_until = null where premium and not dev and prem_until <= now() $$;

create or replace function public.moki_admin_link_make(p_admin text, p_tier text, p_n int, p_unit text, p_count int, p_note text, p_valid int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c text; o text[] := '{}'; i int; j int; b bytea; al text := 'BCDFGHJKLMNPQRSTVWXZbcdfghjkmnpqrstvwxz23456789';
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  if p_tier not in ('basic', 'premium') or p_unit not in ('day', 'week', 'month', 'year') or p_n not between 1 and 999 or p_count not between 1 and 25 then return jsonb_build_object('err', 'bad'); end if;
  if public.moki_dur(p_n, p_unit) > interval '10 years' then return jsonb_build_object('err', 'long'); end if;
  for i in 1..p_count loop
    c := '';
    while length(c) < 16 loop b := extensions.gen_random_bytes(32); for j in 0..31 loop exit when length(c) >= 16; if get_byte(b, j) < 235 then c := c || substr(al, get_byte(b, j) % 47 + 1, 1); end if; end loop; end loop;
    insert into public.moki_prem_link(code, tier, n, unit, note, expires) values (c, p_tier, p_n, p_unit, left(btrim(coalesce(p_note, '')), 60), case when p_valid between 1 and 365 then now() + make_interval(days => p_valid) end);
    o := o || c;
  end loop;
  return jsonb_build_object('ok', true, 'codes', to_jsonb(o));
end $$;
create or replace function public.moki_admin_links(p_admin text) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'links', coalesce((select jsonb_agg(jsonb_build_object('code', l.code, 'tier', l.tier, 'n', l.n, 'unit', l.unit, 'note', l.note, 'at', l.created, 'exp', l.expires, 'state', public.moki_link_state(l), 'name', coalesce((select a.name from public.moki_acc a where a.id = l.acc), l.name), 'used', l.claimed_at) order by l.created desc, l.code) from (select * from public.moki_prem_link order by created desc limit 300) l), '[]'::jsonb),
    'subs', coalesce((select jsonb_agg(x order by x->>'until') from (
      select jsonb_build_object('name', name, 'tier', 'premium', 'until', prem_until) x from public.moki_acc where premium and prem_until is not null
      union all select jsonb_build_object('name', name, 'tier', 'basic', 'until', basic_until) from public.moki_acc where basic_until > now()) s), '[]'::jsonb));
end $$;
create or replace function public.moki_admin_link_act(p_admin text, p_code text, p_act text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare k int;
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  if p_act = 'revoke' then update public.moki_prem_link set revoked = true where code = p_code and claimed_at is null and not revoked;
  elsif p_act = 'delete' then delete from public.moki_prem_link l where l.code = p_code and public.moki_link_state(l) <> 'open';
  else return jsonb_build_object('err', 'bad'); end if;
  get diagnostics k = row_count; return jsonb_build_object('ok', k > 0);
end $$;
create or replace function public.moki_admin_sub_end(p_admin text, p_name text, p_tier text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare k int;
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  if p_tier = 'basic' then update public.moki_acc set basic_until = null where name_l = lower(btrim(coalesce(p_name, ''))) and basic_until is not null;
  else update public.moki_acc set premium = false, prem_until = null where name_l = lower(btrim(coalesce(p_name, ''))) and premium and prem_until is not null and not dev; end if;
  get diagnostics k = row_count; return jsonb_build_object('ok', k > 0);
end $$;

-- Vorschau im Chat und auf der Einloese-Seite (auch ohne Konto): nur Art, Laufzeit und Zustand, nie wer eingeloest hat
create or replace function public.moki_link_info(p_token text, p_codes text[]) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token);
begin
  if coalesce(cardinality(p_codes), 0) not between 1 and 20 then return '{}'::jsonb; end if;
  return coalesce((select jsonb_object_agg(l.code, jsonb_build_object('tier', l.tier, 'n', l.n, 'unit', l.unit, 'state', public.moki_link_state(l), 'mine', l.acc is not null and l.acc = a, 'exp', l.expires, 'until', case when l.acc = a then l.until end)) from public.moki_prem_link l where l.code = any(p_codes)), '{}'::jsonb);
end $$;
create or replace function public.moki_link_redeem(p_token text, p_code text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); l public.moki_prem_link%rowtype; r public.moki_acc%rowtype; u timestamptz; d interval; s text;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  select * into l from public.moki_prem_link where code = p_code for update;
  if not found then return jsonb_build_object('err', 'none'); end if;
  s := public.moki_link_state(l);
  if s = 'used' and l.acc = a then return jsonb_build_object('ok', true, 'already', true, 'tier', l.tier, 'until', l.until); end if;
  if s <> 'open' then return jsonb_build_object('err', s); end if;
  select * into r from public.moki_acc where id = a for update;
  if r.premium and not r.dev and r.prem_until <= now() then r.premium := false; r.prem_until := null; end if;
  if r.dev or (r.premium and r.prem_until is null) then return jsonb_build_object('err', 'have'); end if;   -- Premium fuer immer: der Link bleibt heil und kann verschenkt werden
  d := public.moki_dur(l.n, l.unit);
  if l.tier = 'premium' then
    u := greatest(now(), coalesce(r.prem_until, now())) + d;
    if u > now() + interval '20 years' then return jsonb_build_object('err', 'long'); end if;
    -- laufendes Basic geht nicht verloren, sondern laeuft danach weiter
    update public.moki_acc set premium = true, premium_at = case when r.premium then premium_at else now() end, prem_until = u, basic_until = case when r.basic_until > now() then r.basic_until + d end where id = a;
  else
    u := greatest(now(), coalesce(r.basic_until, now()), coalesce(r.prem_until, now())) + d;
    if u > now() + interval '20 years' then return jsonb_build_object('err', 'long'); end if;
    update public.moki_acc set basic_until = u where id = a;
  end if;
  update public.moki_prem_link set acc = a, name = r.name, claimed_at = now(), until = u where code = l.code;
  return jsonb_build_object('ok', true, 'tier', l.tier, 'until', u, 'later', l.tier = 'basic' and r.premium);
end $$;

-- echte Links stoeren den Chat-Filter nicht (zufaellige Buchstaben koennten sonst wie ein Wort aussehen); erfundene Codes werden normal geprueft
create or replace function public.moki_link_strip(t text) returns text language plpgsql stable security definer set search_path to '' as $$
declare c text;
begin
  if t is null or t not like '%/#/p/%' then return t; end if;
  for c in select distinct m[1] from regexp_matches(t, 'mokiorg\.netlify\.app/#/p/([A-Za-z0-9]{16})\M', 'g') m loop
    if exists (select 1 from public.moki_prem_link where code = c) then t := replace(replace(t, 'https://mokiorg.netlify.app/#/p/' || c, ' '), 'mokiorg.netlify.app/#/p/' || c, ' '); end if;
  end loop;
  return t;
end $$;

do $do$
declare s text; n text; f text;
begin
  -- Aussehen: Basic darf dasselbe wie Premium. Dazu das Feld basic (eigenes Abzeichen).
  foreach f in array array['moki_acc_who', 'moki_streak_board', 'moki_profile_get', 'moki_soc_state', 'moki_profile_set'] loop
    s := pg_get_functiondef((select oid from pg_proc where proname = f and pronamespace = 'public'::regnamespace));
    n := regexp_replace(s, '([rmx])\.premium, \1\.dev(, \1\.nik|\))', '(\1.premium or coalesce(\1.basic_until > now(), false)), \1.dev\2', 'g'); if n = s then raise exception '% (aussehen)', f; end if;
    if f <> 'moki_profile_set' then s := n; n := regexp_replace(s, '''(prem|premium)'', ([rmx])\.premium,', '''\1'', \2.premium, ''basic'', coalesce(\2.basic_until > now(), false),'); if n = s then raise exception '% (basic)', f; end if; end if;
    if f = 'moki_acc_who' then
      s := n; n := replace(s, '  select * into r from public.moki_acc where id = a;', E'  update public.moki_acc set premium = false, prem_until = null where id = a and premium and not dev and prem_until <= now();\n  select * into r from public.moki_acc where id = a;'); if n = s then raise exception 'who tick'; end if;
      s := n; n := replace(s, '''dev'', r.dev, ''nik''', '''prem_until'', r.prem_until, ''basic_until'', case when r.basic_until > now() then r.basic_until end, ''dev'', r.dev, ''nik'''); if n = s then raise exception 'who until'; end if;
    end if;
    execute n;
  end loop;
  s := pg_get_functiondef('public.moki_board(text,text)'::regprocedure);
  n := replace(s, 'select name, created, premium, dev,', 'select name, created, premium, coalesce(basic_until > now(), false) basic, dev,');
  n := regexp_replace(n, 'premium, dev(, nik, wicht\)|\))', '(premium or coalesce(basic_until > now(), false)), dev\1', 'g');
  n := replace(n, '''prem'', t.premium,', '''prem'', t.premium, ''basic'', t.basic,');
  if n not like '%''basic'', t.basic%' or n not like '%false) basic, dev%' or (length(n) - length(replace(n, '(premium or', ''))) <> 33 then raise exception 'moki_board'; end if; execute n;
  -- Kauf und direktes Vergeben: wie bisher fuer immer. Wer Premium nur auf Zeit hat, darf es trotzdem kaufen.
  s := pg_get_functiondef('public.moki_prem_request(text)'::regprocedure); n := replace(s, 'if r.premium then', 'if r.premium and r.prem_until is null then'); if n = s then raise exception 'request'; end if; execute n;
  s := pg_get_functiondef('public.moki_admin_prem_decide(text,uuid,boolean)'::regprocedure); n := replace(s, 'set premium = true, premium_at = now()', 'set premium = true, prem_until = null, premium_at = now()'); if n = s then raise exception 'decide'; end if; execute n;
  s := pg_get_functiondef('public.moki_admin_prem_set(text,text,boolean)'::regprocedure); n := replace(s, 'set premium = p_on,', 'set premium = p_on, prem_until = null,'); if n = s then raise exception 'set'; end if; execute n;
  s := pg_get_functiondef('public.moki_admin_dev_set(text,text,boolean)'::regprocedure); n := replace(s, 'update public.moki_acc set dev = p_on,', 'update public.moki_acc set dev = p_on, prem_until = case when p_on then null else prem_until end,'); if n = s then raise exception 'dev'; end if; execute n;
  s := pg_get_functiondef('public.moki_gift_claim(text,text)'::regprocedure); n := replace(s, 'set premium = true, premium_at', 'set premium = true, prem_until = null, premium_at'); if n = s then raise exception 'gift'; end if; execute n;
  s := pg_get_functiondef('public.moki_admin_prem_list(text)'::regprocedure); n := replace(s, '''at'', a.premium_at, ''dev''', '''at'', a.premium_at, ''until'', a.prem_until, ''dev'''); if n = s then raise exception 'list'; end if; execute n;
  s := pg_get_functiondef('public.moki_mod_check(text)'::regprocedure);
  n := replace(s, 'declare f text := public.moki_mod_forms(t); d text; k text; r text := lower(coalesce(t, ''''));', 'declare f text; d text; k text; r text;');
  n := regexp_replace(n, '\nbegin\n', E'\nbegin\n  t := public.moki_link_strip(t); f := public.moki_mod_forms(t); r := lower(coalesce(t, ''''));\n'); if n not like '%moki_link_strip%' or n not like '%declare f text; d%' then raise exception 'mod_check'; end if; execute n;
end $do$;
revoke all on function public.moki_prem_tick(), public.moki_link_strip(text), public.moki_link_state(public.moki_prem_link), public.moki_dur(int, text) from public, anon, authenticated;
select cron.schedule('moki-premium-ablauf', '* * * * *', 'select public.moki_prem_tick()');

-- GIFs im Chat gehoeren auch zu Premium Basic
do $do$
declare s text; n text; f text;
begin
  foreach f in array array['moki_gif_who', 'moki_chat_send'] loop
    s := pg_get_functiondef((select oid from pg_proc where proname = f and pronamespace = 'public'::regnamespace));
    n := replace(s, 'coalesce((select premium from public.moki_acc where id = a), false)', 'coalesce((select premium or coalesce(basic_until > now(), false) from public.moki_acc where id = a), false)');
    if n = s then raise exception '%', f; end if; execute n;
  end loop;
end $do$;
