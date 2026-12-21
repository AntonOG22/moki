-- Freunde, Chats, "online"-Anzeige und echte Top-Liste (neues Moki-Design). Alles nur ueber die Funktionen unten erreichbar.
create table if not exists public.moki_friend (
  lo uuid not null references public.moki_acc(id) on delete cascade,
  hi uuid not null references public.moki_acc(id) on delete cascade,
  asker uuid not null, ok boolean not null default false, created timestamptz not null default now(),
  primary key (lo, hi), check (lo < hi));
create index if not exists moki_friend_hi on public.moki_friend(hi);
create table if not exists public.moki_msg (
  id bigint generated always as identity primary key,
  lo uuid not null references public.moki_acc(id) on delete cascade,
  hi uuid not null references public.moki_acc(id) on delete cascade,
  frm uuid not null, txt text, game text, seen boolean not null default false, created timestamptz not null default now(),
  check (lo < hi), check (char_length(coalesce(txt, '')) <= 300), check ((txt is null) <> (game is null)));
create index if not exists moki_msg_pair on public.moki_msg(lo, hi, id desc);
create index if not exists moki_msg_hi on public.moki_msg(hi);
create index if not exists moki_msg_frm on public.moki_msg(frm, created);
create table if not exists public.moki_mute (
  acc uuid not null references public.moki_acc(id) on delete cascade,
  other uuid not null references public.moki_acc(id) on delete cascade,
  blocked boolean not null default false, primary key (acc, other));
create index if not exists moki_mute_other on public.moki_mute(other);
create table if not exists public.moki_online (
  acc uuid primary key references public.moki_acc(id) on delete cascade, at timestamptz not null default now(), game text);
create table if not exists public.moki_report (
  id bigint generated always as identity primary key, by_name text not null, about_name text not null,
  by_acc uuid references public.moki_acc(id) on delete set null, about_acc uuid references public.moki_acc(id) on delete set null,
  msgs jsonb not null default '[]'::jsonb, created timestamptz not null default now(), done boolean not null default false);
create index if not exists moki_report_by on public.moki_report(by_acc);
create index if not exists moki_report_about on public.moki_report(about_acc);
alter table public.moki_friend enable row level security;
alter table public.moki_msg enable row level security;
alter table public.moki_mute enable row level security;
alter table public.moki_online enable row level security;
alter table public.moki_report enable row level security;
revoke all on public.moki_friend, public.moki_msg, public.moki_mute, public.moki_online, public.moki_report from anon, authenticated;

create or replace function public.moki_acc_named(p_name text) returns uuid language sql stable security definer set search_path to '' as
$$ select id from public.moki_acc where name_l = lower(btrim(coalesce(p_name, ''))) $$;
create or replace function public.moki_acc_banned(a uuid) returns boolean language sql stable security definer set search_path to '' as
$$ select exists (select 1 from public.moki_acc_ban where acc = a and lifted is null and started is not null and (until is null or until > now())) $$;
create or replace function public.moki_are_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path to '' as
$$ select exists (select 1 from public.moki_friend where lo = least(a, b) and hi = greatest(a, b) and ok) $$;
revoke all on function public.moki_acc_named(text), public.moki_acc_banned(uuid), public.moki_are_friends(uuid, uuid) from public, anon, authenticated;

-- Freunde, Anfragen und ungelesene Nachrichten in einem Abruf; meldet zugleich "ich bin da"
create or replace function public.moki_soc_state(p_token text, p_game text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); fr jsonb; inn jsonb; outt jsonb; blk jsonb; g text;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  g := case when p_game ~ '^[a-z0-9-]{1,60}$' then p_game end;
  insert into public.moki_online(acc, at, game) values (a, now(), g) on conflict (acc) do update set at = now(), game = excluded.game;
  select coalesce(jsonb_agg(x.j order by x.la desc nulls last, x.name), '[]'::jsonb) into fr from (
    select m.name, l.created la, jsonb_build_object('name', m.name, 'prem', m.premium, 'dev', m.dev,
      'avatar', case when m.avatar = 'i:dev' and not m.dev then '' else m.avatar end,
      'frame', case when public.moki_prof_ok('frame', m.frame, m.premium, m.dev, m.nik, m.wicht) then m.frame else '' end,
      'on', coalesce(o.at > now() - interval '100 seconds', false),
      'game', case when o.at > now() - interval '100 seconds' then o.game end,
      'ago', extract(epoch from now() - o.at)::bigint,
      'mute', coalesce(mu.other is not null, false),
      'un', (select count(*) from public.moki_msg u where u.lo = f.lo and u.hi = f.hi and u.frm = m.id and not u.seen),
      'last', case when l.id is null then null else jsonb_build_object('me', l.frm = a, 't', l.txt, 'g', l.game, 'z', (extract(epoch from l.created) * 1000)::bigint) end) j
    from public.moki_friend f join public.moki_acc m on m.id = case when f.lo = a then f.hi else f.lo end
    left join public.moki_online o on o.acc = m.id
    left join public.moki_mute mu on mu.acc = a and mu.other = m.id
    left join lateral (select * from public.moki_msg q where q.lo = f.lo and q.hi = f.hi order by q.id desc limit 1) l on true
    where (f.lo = a or f.hi = a) and f.ok) x;
  select coalesce(jsonb_agg(jsonb_build_object('name', m.name, 'avatar', case when m.avatar = 'i:dev' and not m.dev then '' else m.avatar end) order by f.created desc), '[]'::jsonb) into inn
    from public.moki_friend f join public.moki_acc m on m.id = f.asker where (f.lo = a or f.hi = a) and not f.ok and f.asker <> a;
  select coalesce(jsonb_agg(m.name order by f.created desc), '[]'::jsonb) into outt
    from public.moki_friend f join public.moki_acc m on m.id = case when f.lo = a then f.hi else f.lo end where f.asker = a and not f.ok;
  select coalesce(jsonb_agg(m.name order by m.name), '[]'::jsonb) into blk from public.moki_mute u join public.moki_acc m on m.id = u.other where u.acc = a and u.blocked;
  return jsonb_build_object('ok', true, 'friends', fr, 'inn', inn, 'out', outt, 'blocked', blk);
end $$;

create or replace function public.moki_soc_add(p_token text, p_name text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name); f public.moki_friend%rowtype;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  if b is null then return jsonb_build_object('err', 'name'); end if;
  if a = b then return jsonb_build_object('err', 'self'); end if;
  select * into f from public.moki_friend where lo = least(a, b) and hi = greatest(a, b);
  if found then
    if f.ok then return jsonb_build_object('err', 'already'); end if;
    if f.asker = a then return jsonb_build_object('err', 'sent'); end if;
    update public.moki_friend set ok = true where lo = f.lo and hi = f.hi; return jsonb_build_object('ok', true, 'friend', true);
  end if;
  if (select count(*) from public.moki_friend where lo = a or hi = a) >= 150 or (select count(*) from public.moki_friend where asker = a and not ok) >= 25 then return jsonb_build_object('err', 'limit'); end if;
  delete from public.moki_mute where acc = a and other = b and blocked;
  -- blockiert: nichts anlegen, aber auch nichts verraten
  if exists (select 1 from public.moki_mute where acc = b and other = a and blocked) then return jsonb_build_object('ok', true); end if;
  insert into public.moki_friend(lo, hi, asker) values (least(a, b), greatest(a, b), a) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.moki_soc_answer(p_token text, p_name text, p_ok boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name);
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if p_ok then update public.moki_friend set ok = true where lo = least(a, b) and hi = greatest(a, b) and asker = b and not ok;
  else delete from public.moki_friend where lo = least(a, b) and hi = greatest(a, b) and asker = b and not ok; end if;
  return jsonb_build_object('ok', found);
end $$;

-- p_act: remove | mute | unmute | block | unblock
create or replace function public.moki_soc_set(p_token text, p_name text, p_act text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name);
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if b is null or a = b then return jsonb_build_object('err', 'name'); end if;
  if p_act in ('remove', 'block') then delete from public.moki_friend where lo = least(a, b) and hi = greatest(a, b); end if;
  if p_act = 'mute' then insert into public.moki_mute(acc, other) values (a, b) on conflict do nothing;
  elsif p_act = 'block' then insert into public.moki_mute(acc, other, blocked) values (a, b, true) on conflict (acc, other) do update set blocked = true;
  elsif p_act in ('unmute', 'unblock') then delete from public.moki_mute where acc = a and other = b;
  elsif p_act <> 'remove' then return jsonb_build_object('err', 'act'); end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.moki_chat_get(p_token text, p_name text, p_after bigint default 0) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name); r jsonb;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if b is null or not public.moki_are_friends(a, b) then return jsonb_build_object('err', 'friend'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('i', q.id, 'me', q.frm = a, 't', q.txt, 'g', q.game, 'z', (extract(epoch from q.created) * 1000)::bigint) order by q.id), '[]'::jsonb) into r
    from (select * from public.moki_msg where lo = least(a, b) and hi = greatest(a, b) and id > coalesce(p_after, 0) order by id desc limit 80) q;
  update public.moki_msg set seen = true where lo = least(a, b) and hi = greatest(a, b) and frm = b and not seen;
  return jsonb_build_object('ok', true, 'msgs', r);
end $$;

create or replace function public.moki_chat_send(p_token text, p_name text, p_txt text default null, p_game text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name); l uuid; h uuid; n bigint;
  t text := nullif(btrim(regexp_replace(coalesce(p_txt, ''), '[[:cntrl:]]', ' ', 'g')), ''); g text := case when p_game ~ '^[a-z0-9-]{1,60}$' then p_game end;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  if b is null or not public.moki_are_friends(a, b) then return jsonb_build_object('err', 'friend'); end if;
  if g is not null then t := null; end if;
  if (t is null and g is null) or char_length(coalesce(t, '')) > 300 then return jsonb_build_object('err', 'len'); end if;
  if (select count(*) from public.moki_msg where frm = a and created > now() - interval '1 minute') >= 20
    or (select count(*) from public.moki_msg where frm = a and created > now() - interval '1 day') >= 1000 then return jsonb_build_object('err', 'limit'); end if;
  l := least(a, b); h := greatest(a, b);
  insert into public.moki_msg(lo, hi, frm, txt, game) values (l, h, a, t, g) returning id into n;
  if n % 20 = 0 then delete from public.moki_msg where lo = l and hi = h and id < (select min(id) from (select id from public.moki_msg where lo = l and hi = h order by id desc limit 200) k); end if;
  return jsonb_build_object('ok', true, 'i', n);
end $$;

create or replace function public.moki_soc_report(p_token text, p_name text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name); m jsonb;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if b is null or a = b or not public.moki_are_friends(a, b) then return jsonb_build_object('err', 'friend'); end if;
  if (select count(*) from public.moki_report where by_acc = a and created > now() - interval '1 day') >= 5 then return jsonb_build_object('err', 'limit'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('von', case when q.frm = a then 'melder' else 'gemeldet' end, 't', q.txt, 'g', q.game, 'z', q.created) order by q.id), '[]'::jsonb) into m
    from (select * from public.moki_msg where lo = least(a, b) and hi = greatest(a, b) order by id desc limit 40) q;
  insert into public.moki_report(by_name, about_name, by_acc, about_acc, msgs) select x.name, y.name, a, b, m from public.moki_acc x, public.moki_acc y where x.id = a and y.id = b;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.moki_admin_reports(p_admin text) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'von', by_name, 'ueber', about_name, 'msgs', msgs, 'z', created, 'done', done) order by id desc), '[]'::jsonb) from (select * from public.moki_report order by id desc limit 100) r);
end $$;

-- Echte Reihenfolge aus der Moki-Statistik (Spielstarts): top = letzte 7 Tage, pop = letzte 60 Tage. Zahlen bleiben intern.
create or replace function public.moki_top_games() returns jsonb language sql stable security definer set search_path to '' as $$
  with d as (select key, day, n from public.moki_stats_daily where metric = 'play' and day > (now() at time zone 'Europe/Berlin')::date - 60)
  select jsonb_build_object('ok', true,
    'top', (select coalesce(jsonb_agg(key order by s desc, key), '[]'::jsonb) from (select key, sum(n) s from d where day > (now() at time zone 'Europe/Berlin')::date - 7 group by key order by s desc, key limit 30) x),
    'pop', (select coalesce(jsonb_agg(key order by s desc, key), '[]'::jsonb) from (select key, sum(n) s from d group by key order by s desc, key limit 400) y)) $$;
