-- Moki Shop: Muenzen, Tagesaufgaben auf dem Server, Kaeufe und Angelegtes (Oberflaeche bisher nur in moki_shop_test.html)
alter table public.moki_acc add column if not exists coins int not null default 0 check (coins >= 0);
alter table public.moki_acc add column if not exists wear jsonb not null default '{}';
create table if not exists public.moki_play_day(acc uuid not null references public.moki_acc(id) on delete cascade, d date not null, games jsonb not null default '{}', primary key (acc, d));
create table if not exists public.moki_coin_log(id bigint generated always as identity primary key, acc uuid not null references public.moki_acc(id) on delete cascade, n int not null, why text not null, ref text not null, at timestamptz not null default now(), unique (acc, ref));
create table if not exists public.moki_shop_item(id text primary key, kind text not null, price int not null check (price > 0), active boolean not null default true);
create table if not exists public.moki_own(acc uuid not null references public.moki_acc(id) on delete cascade, item text not null references public.moki_shop_item(id), at timestamptz not null default now(), primary key (acc, item));
alter table public.moki_play_day enable row level security; alter table public.moki_coin_log enable row level security; alter table public.moki_shop_item enable row level security; alter table public.moki_own enable row level security;
revoke all on public.moki_play_day, public.moki_coin_log, public.moki_shop_item, public.moki_own from anon, authenticated;
insert into public.moki_shop_item(id, kind, price) values ('c-ozean','chat',200),('c-wald','chat',200),('c-kirsche','chat',200),('c-traube','chat',250),('c-sonne','chat',250),('c-zucker','chat',250),('c-nacht','chat',300),('c-gold','chat',300),
('t-jaeger','title',250),('t-fuchs','title',250),('t-combo','title',250),('t-pilz','title',250),('t-kenner','title',250),
('b-berge','bg',500),('b-meer','bg',500),('b-stadt','bg',500),('b-all','bg',500),('b-pixel','bg',500),
('f-blatt','frame',800),('f-donut','frame',800),('f-pixel','frame',800),('f-zahn','frame',800),('f-orbit','frame',1500),('f-lava','frame',1500),('f-bogen','frame',1500),('f-drache','frame',3000) on conflict (id) do update set kind = excluded.kind, price = excluded.price;
-- eine Buchung, jeder Grund (ref) nur einmal pro Konto
create or replace function public.moki_coin_book(a uuid, p_n int, p_why text, p_ref text) returns int language plpgsql security definer set search_path to '' as $$
begin
  insert into public.moki_coin_log(acc, n, why, ref) values (a, p_n, p_why, p_ref) on conflict (acc, ref) do nothing; if not found then return 0; end if;
  update public.moki_acc set coins = coins + p_n where id = a; return p_n;
end $$;
create or replace function public.moki_coin_tasks(a uuid, p_d date) returns jsonb language sql stable security definer set search_path to '' as $$
  with g as (select k.key id, (k.value #>> '{}')::bigint s, c.cat from public.moki_play_day p, jsonb_each(p.games) k left join public.moki_game_cat c on c.id = k.key where p.acc = a and p.d = p_d),
  t as (select (array['fa','ge','ka','si','st','sp','ab','de'])[((p_d - date '1970-01-01') % 8) + 1] cat)
  select jsonb_build_object('cat', t.cat, 's', (select coalesce(sum(s), 0) from g), 'g', (select count(*) from g where s >= 60 and cat is not null), 'k', (select coalesce(sum(g.s), 0) from g where g.cat = t.cat)) from t $$;
create or replace function public.moki_coin_calc(a uuid) returns int language plpgsql security definer set search_path to '' as $$
declare d date := (now() at time zone 'Europe/Berlin')::date; x date; t jsonb; n int := 0; c int; st public.moki_streak%rowtype; b record;
begin
  n := n + public.moki_coin_book(a, 10, 'tag', 'd:' || d);
  foreach x in array array[d - 1, d] loop
    t := public.moki_coin_tasks(a, x); c := 0;
    if (t ->> 's')::bigint >= 900 then n := n + public.moki_coin_book(a, 10, 'aufgabe', 't:' || x || ':s'); c := c + 1; end if;
    if (t ->> 'g')::bigint >= 3 then n := n + public.moki_coin_book(a, 10, 'aufgabe', 't:' || x || ':g'); c := c + 1; end if;
    if (t ->> 'k')::bigint >= 300 then n := n + public.moki_coin_book(a, 10, 'aufgabe', 't:' || x || ':k'); c := c + 1; end if;
    if c = 3 then n := n + public.moki_coin_book(a, 10, 'alle', 't:' || x || ':alle'); end if;
  end loop;
  select * into st from public.moki_streak where acc = a;
  if found then
    if st.cur >= 7 then n := n + public.moki_coin_book(a, 50, 'streak', 's:7:' || st.since::date); end if;
    if st.cur >= 14 then n := n + public.moki_coin_book(a, 100, 'streak', 's:14:' || st.since::date); end if;
    for c in 1 .. st.cur / 30 loop n := n + public.moki_coin_book(a, 250, 'streak', 's:' || c * 30 || ':' || st.since::date); end loop;
  end if;
  for b in select id from public.moki_badge where acc = a loop n := n + public.moki_coin_book(a, 25, 'abzeichen', 'b:' || b.id); end loop;
  return n;
end $$;
create or replace function public.moki_shop_state(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); g int; d date := (now() at time zone 'Europe/Berlin')::date; w jsonb;
begin
  if a is null then return jsonb_build_object('ok', true, 'items', (select jsonb_object_agg(id, price) from public.moki_shop_item where active)); end if;
  perform 1 from public.moki_acc where id = a for update;
  perform public.moki_badge_calc(a); g := public.moki_coin_calc(a);
  return (select jsonb_build_object('ok', true, 'bal', m.coins, 'got', g, 'wear', m.wear, 'tasks', public.moki_coin_tasks(a, d),
    'done', (select coalesce(jsonb_agg(substring(ref from 14)), '[]'::jsonb) from public.moki_coin_log where acc = a and ref like 't:' || d || ':%'),
    'own', (select coalesce(jsonb_agg(item order by at desc), '[]'::jsonb) from public.moki_own where acc = a),
    'items', (select jsonb_object_agg(id, price) from public.moki_shop_item where active),
    'log', (select coalesce(jsonb_agg(jsonb_build_object('n', l.n, 'w', l.why, 'r', l.ref, 'z', (extract(epoch from l.at) * 1000)::bigint) order by l.id desc), '[]'::jsonb) from (select * from public.moki_coin_log where acc = a order by id desc limit 40) l)) from public.moki_acc m where m.id = a);
end $$;
create or replace function public.moki_shop_buy(p_token text, p_item text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); i public.moki_shop_item%rowtype; c int;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  select coins into c from public.moki_acc where id = a for update;
  select * into i from public.moki_shop_item where id = p_item and active; if not found then return jsonb_build_object('err', 'item'); end if;
  if exists (select 1 from public.moki_own where acc = a and item = p_item) then return jsonb_build_object('err', 'own'); end if;
  if c < i.price then return jsonb_build_object('err', 'coins'); end if;
  insert into public.moki_own(acc, item) values (a, p_item);
  insert into public.moki_coin_log(acc, n, why, ref) values (a, -i.price, 'kauf', 'k:' || p_item);
  update public.moki_acc set coins = coins - i.price where id = a returning coins into c;
  return jsonb_build_object('ok', true, 'bal', c);
end $$;
create or replace function public.moki_shop_wear(p_token text, p_kind text, p_item text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); w jsonb;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if p_kind not in ('frame', 'title', 'bg', 'chat') then return jsonb_build_object('err', 'item'); end if;
  if coalesce(p_item, '') = '' then update public.moki_acc set wear = wear - p_kind where id = a returning wear into w;
  elsif exists (select 1 from public.moki_own o join public.moki_shop_item i on i.id = o.item where o.acc = a and i.id = p_item and i.kind = p_kind) then update public.moki_acc set wear = wear || jsonb_build_object(p_kind, p_item) where id = a returning wear into w;
  else return jsonb_build_object('err', 'item'); end if;
  return jsonb_build_object('ok', true, 'wear', w);
end $$;
revoke all on function public.moki_coin_book(uuid, int, text, text), public.moki_coin_tasks(uuid, date), public.moki_coin_calc(uuid) from public, anon, authenticated;
grant execute on function public.moki_shop_state(text), public.moki_shop_buy(text, text), public.moki_shop_wear(text, text, text) to anon;
do $do$ declare s text; begin
  s := pg_get_functiondef('public.moki_stats_push(text,jsonb,integer,integer)'::regprocedure);
  if s not like '%moki_play_day%' then
    s := replace(s, '  gs := r.game_secs;', $b$  if add <> '{}'::jsonb then   -- Tagesaufgaben: Spielzeit pro Tag und Spiel
    insert into public.moki_play_day as pd(acc, d, games) values (a, (now() at time zone 'Europe/Berlin')::date, add) on conflict (acc, d) do update set games = (select jsonb_object_agg(z.key, z.s) from (select q.key, sum((q.value #>> '{}')::bigint) s from (select * from jsonb_each(pd.games) union all select * from jsonb_each(excluded.games)) q group by q.key) z);
    delete from public.moki_play_day where acc = a and d < current_date - 8;
  end if;
  gs := r.game_secs;$b$);
    if s not like '%moki_play_day%' then raise exception 'push'; end if; execute s;
  end if;
  s := pg_get_functiondef('public.moki_board(text,text)'::regprocedure);
  if s not like '%wear%' then s := replace(replace(s, $a$'ncol', t.nc)$a$, $b$'ncol', t.nc, 'wear', t.wear)$b$), 'basic, dev, claude,', 'basic, dev, claude, wear,'); if s not like '%t.wear%' then raise exception 'board'; end if; execute s; end if;
  s := pg_get_functiondef('public.moki_streak_board(text)'::regprocedure);
  if s not like '%wear%' then s := replace(replace(s, $a$'dev', x.dev,$a$, $b$'dev', x.dev, 'wear', x.wear,$b$), $a$'claude', true,$a$, $b$'claude', true, 'wear', c.wear,$b$); if s not like '%x.wear%' then raise exception 'sboard'; end if; execute s; end if;
  s := pg_get_functiondef('public.moki_profile_get(text,text)'::regprocedure);
  if s not like '%wear%' then s := replace(s, $a$'claude', r.claude,$a$, $b$'claude', r.claude, 'wear', r.wear,$b$); if s not like '%wear%' then raise exception 'get'; end if; execute s; end if;
  s := pg_get_functiondef('public.moki_acc_who(text)'::regprocedure);
  if s not like '%wear%' then s := replace(s, $a$'claude', r.claude,$a$, $b$'claude', r.claude, 'wear', r.wear,$b$); if s not like '%wear%' then raise exception 'who'; end if; execute s; end if;
  s := pg_get_functiondef('public.moki_soc_state(text,text)'::regprocedure);
  if s not like '%wear%' then s := replace(s, $a$'claude', m.claude,$a$, $b$'claude', m.claude, 'wear', m.wear,$b$); if s not like '%wear%' then raise exception 'soc'; end if; execute s; end if;
end $do$;

-- Jeder startet mit 0 Muenzen
create or replace function public.moki_coin_book(a uuid, p_n int, p_why text, p_ref text) returns int language plpgsql security definer set search_path to '' as $$
declare k int := p_n;
begin
  -- Start bei 0: solange es noch keine Startbuchung gibt, zaehlt alles schon Geschaffte 0 Muenzen
  if not exists (select 1 from public.moki_coin_log where acc = a and ref = 'start') then k := 0; end if;
  insert into public.moki_coin_log(acc, n, why, ref) values (a, k, p_why, p_ref) on conflict (acc, ref) do nothing; if not found then return 0; end if;
  if k <> 0 then update public.moki_acc set coins = coins + k where id = a; end if; return k;
end $$;
do $do$ declare s text; begin
  s := pg_get_functiondef('public.moki_coin_calc(uuid)'::regprocedure);
  if s not like '%''start''%' then s := replace(s, E'  return n;\nend', E'  insert into public.moki_coin_log(acc, n, why, ref) values (a, 0, ''start'', ''start'') on conflict (acc, ref) do nothing;\n  return n;\nend'); if s not like '%''start''%' then raise exception 'calc'; end if; execute s; end if;
  s := pg_get_functiondef('public.moki_shop_state(text)'::regprocedure);
  if s not like '%n <> 0%' then
    s := replace(s, 'from public.moki_coin_log where acc = a order by id desc limit 40', 'from public.moki_coin_log where acc = a and n <> 0 order by id desc limit 40');
    s := replace(s, $a$'got', g,$a$, $b$'got', g, 'first', exists (select 1 from public.moki_coin_log where acc = a and ref = 'd:' || d and n = 0),$b$);
    if s not like '%n <> 0%' or s not like '%''first''%' then raise exception 'state'; end if; execute s; end if;
end $do$;

-- Erst den Tag (Streak, Tages-Abzeichen) buchen, dann den Start bei 0
do $do$ declare s text; begin
  s := pg_get_functiondef('public.moki_shop_state(text)'::regprocedure);
  if s not like '%moki_day%' then s := replace(s, 'perform public.moki_badge_calc(a);', 'perform public.moki_day(p_token); perform public.moki_badge_calc(a);'); execute s; end if;
end $do$;
