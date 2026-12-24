-- Abzeichen (berechnet der Server aus echten Daten) und Reaktionen im Chat
create table if not exists public.moki_game_cat(id text primary key, cat text not null);
create table if not exists public.moki_badge_def(id text primary key, m text not null, goal bigint not null);
create table if not exists public.moki_badge(acc uuid not null references public.moki_acc(id) on delete cascade, id text not null, at timestamptz not null default now(), told boolean not null default false, primary key (acc, id));
alter table public.moki_game_cat enable row level security; alter table public.moki_badge_def enable row level security; alter table public.moki_badge enable row level security;
revoke all on public.moki_game_cat, public.moki_badge_def, public.moki_badge from anon, authenticated;
alter table public.moki_acc add column if not exists badge_show text[] not null default '{}';
alter table public.moki_msg add column if not exists rx text;
insert into public.moki_game_cat(id, cat) values ('drive-mad','fa'),('ragdoll-hit','ka'),('hill-climb-racing','fa'),('burger-tycoon','si'),('hills-of-steel','fa'),('my-perfect-hotel','si'),('level-devil','ge'),('fruit-ninja','ge'),('slice-master','ge'),('angry-birds','ge'),('subway-surfers','ge'),('kick-the-buddy','si'),('mad-skills-motocross-2','fa'),('drift-hunters','fa'),('zombie-rush','ka'),('stickman-gta','ab'),('war-of-sticks','st'),('johnny-trigger','ka'),('rogue-sergeant','ka'),('ultimate-car-driving','fa'),('tank-stars','ka'),('open-panzer-front','ka'),('neon-swing','ge'),('golf-orbit','sp'),('bowmasters','ka'),('crossy-road','ge'),('cookie-clicker','si'),('solar-smash','si'),('stick-war-legacy','st'),('count-control-legends','ge'),('eggy-car','fa'),('robo-cleaner-simulator','si'),('harvest-simulator','si'),('doodle-jump','ge'),('block-blast','st'),('stickman-hook','ge'),('flappy-bird','ge'),('retro-bowl','sp'),('idle-restaurants','si'),('airplane-manager','si'),('backrooms-recovery','ab'),('papas-burgeria','si'),('red-ball-4','ge'),('stick-rush','ka'),('smash-it','si'),('tiny-towers','st'),('penguin-diner','si'),('mob-control','st'),('head-soccer','sp'),('stick-defenders','ka'),('ragdoll-chaos','si'),('master-chess','st'),('ping-pong-go','sp'),('murder','ab'),('blumgi-slime','ge'),('stickman-battle','ka'),('longcat','ab'),('ovo-classic','ge'),('beach-boxing-simulator','si'),('idle-mining-empire','si'),('car-circle','fa'),('pilot-life','si'),('kiwi-clicker','si'),('plonky','ge'),('country-balls-world-war','st'),('american-football-real','sp'),('capitalist-bus-driver','si'),('paperio-2','st'),('idle-startup-tycoon','si'),('mad-stick','ka'),('sausage-flip','ge'),('perfect-landing','si'),('ragdoll-fall','ge'),('2048-merge','st'),('sandboxels','si'),('idle-success','si'),('harvest-loop','si'),('blumgi-splash','ge'),('stickman-climb-2','ge'),('blumgi-bounce','ge'),('hidden-objects','st'),('lucky-claw-machine','ge'),('buck-bounce','ge'),('goods-master','st'),('helix-jump','ge'),('stackball','ge'),('cut-the-rope','st'),('snake-pivot','ge'),('gym-stack','ge'),('universal-paperclips','si'),('worldshardestgame','ge'),('hextris','ge'),('granny','ab'),('granny-original','ab'),('granny2','ab'),('granny3','ab'),('stickman-bike','sp'),('tube-jumpers','ge'),('dadish','ab'),('stickman-run','ge'),('hexgl','fa'),('circloo','de'),('roller','ge'),('tunnel-rush','fa'),('tombofthemask','ge'),('balatro','st'),('zombie-highway','ka'),('keyboard-escape','ge'),('zilcargo','si'),('fishing-game','si'),('blumgi-ball','ge'),('blumgi-merge','st'),('blumgi-paintball','ka'),('blumgi-soccer','sp'),('dino-bros','ab'),('gobble','ge'),('hexellent','de'),('idle-cowshed','si'),('free-rider-jumps','fa'),('dune','ab'),('drift-boss','fa'),('monster-match','de'),('moto-trap','fa'),('slime-dunk','sp'),('stack','ge'),('stick-fighter','ka'),('stickman-merge','st'),('crazycars','fa'),('going-balls','ge'),('rooftop-snipers','ka'),('blastar','ka'),('breakout-game','ge'),('supercold','ka'),('flucht','fa'),('jetpack-joyride','ge'),('bacon-survivor','ka'),('slime-journey','ge'),('astrosurvivor','ka'),('digger-escape','ab'),('supercar-legends','fa'),('happy-glass','de'),('kart-bros','fa'),('reel-tycoon','si'),('grandprixhero','fa'),('soccer-random','sp'),('basket-random','sp'),('motox3m2','fa'),('idle-lumber-inc','si') on conflict (id) do update set cat = excluded.cat;
insert into public.moki_badge_def(id, m, goal) values ('t1','secs',3600),('t5','secs',18000),('t10','secs',36000),('t25','secs',90000),('t50','secs',180000),('t100','secs',360000),('t250','secs',900000),('s3','best',3),('s7','best',7),('s14','best',14),('s30','best',30),('s50','best',50),('s100','best',100),('s365','best',365),('g5','games',5),('g10','games',10),('g25','games',25),('g50','games',50),('g100','games',100),('g140','games',140),('m1','one',3600),('m5','one',18000),('m10','one',36000),('fa1','fa',3600),('fa10','fa',36000),('ge1','ge',3600),('ge10','ge',36000),('ka1','ka',3600),('ka10','ka',36000),('si1','si',3600),('si10','si',36000),('st1','st',3600),('st10','st',36000),('sp1','sp',3600),('sp10','sp',36000),('ab1','ab',3600),('ab10','ab',36000),('de1','de',3600),('de10','de',36000),('all8','cats',8),('f1','friends',1),('f5','friends',5),('f10','friends',10),('f25','friends',25),('c1','msgs',1),('c50','msgs',50),('c250','msgs',250),('gif1','gifs',1),('sh1','shares',1),('rx1','rgive',1),('rx25','rget',25),('d7','age',7),('d30','age',30),('d100','age',100),('d365','age',365),('pic','pic',1),('bio','bio',1),('prem','prem',1),('top3','top3',1),('top1','top1',1),('eve','d1224',1),('nye','d1231',1),('ny','d0101',1),('hal','d1031',1),('nik','nik',1),('wic','wic',1),('flo','flakes',100),('qui','stars',12),('dev','dev',1) on conflict (id) do update set m = excluded.m, goal = excluded.goal;
-- Messwerte eines Kontos
create or replace function public.moki_badge_vals(a uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  with r as (select * from public.moki_acc where id = a),
  g as (select k.key id, (k.value #>> '{}')::bigint s, c.cat from r, jsonb_each(r.game_secs) k join public.moki_game_cat c on c.id = k.key),
  k as (select cat, sum(s)::bigint s from g group by cat),
  f as (select case when lo = a then hi else lo end o from public.moki_friend where (lo = a or hi = a) and ok),
  d as (select unnest(days) x from public.moki_streak where acc = a)
  select coalesce((select jsonb_object_agg(cat, s) from k), '{}'::jsonb) || jsonb_build_object(
    'secs', r.play_secs, 'best', coalesce((select best from public.moki_streak where acc = a), 0),
    'games', (select count(*) from g where s >= 60), 'one', coalesce((select max(s) from g), 0), 'cats', (select count(*) from k where s >= 600),
    'friends', (select count(*) from f),
    'msgs', (select count(*) from public.moki_msg where frm = a), 'gifs', (select count(*) from public.moki_msg where frm = a and gif is not null), 'shares', (select count(*) from public.moki_msg where frm = a and game is not null),
    'rgive', (select count(*) from public.moki_msg where (lo = a or hi = a) and frm <> a and rx is not null), 'rget', (select count(*) from public.moki_msg where frm = a and rx is not null),
    'age', extract(day from now() - r.created)::int, 'pic', (r.avatar like 'p:%')::int, 'bio', (r.bio <> '')::int, 'prem', (r.premium or coalesce(r.basic_until > now(), false))::int,
    'nik', r.nik::int, 'wic', r.wicht::int, 'dev', r.dev::int, 'flakes', r.flakes, 'stars', r.stars,
    'top1', (r.play_secs >= 3600 and not exists (select 1 from public.moki_acc o where o.play_secs > r.play_secs))::int,
    'top3', (r.play_secs >= 3600 and (select count(*) from public.moki_acc o where o.play_secs > r.play_secs) < 3)::int,
    'd1224', exists (select 1 from d where to_char(x, 'MMDD') = '1224')::int, 'd1231', exists (select 1 from d where to_char(x, 'MMDD') = '1231')::int,
    'd0101', exists (select 1 from d where to_char(x, 'MMDD') = '0101')::int, 'd1031', exists (select 1 from d where to_char(x, 'MMDD') = '1031')::int) from r $$;
create or replace function public.moki_badge_calc(a uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare v jsonb := public.moki_badge_vals(a);
begin
  insert into public.moki_badge(acc, id) select a, d.id from public.moki_badge_def d where coalesce((v ->> d.m)::bigint, 0) >= d.goal on conflict do nothing;
  return v;
end $$;
-- Ohne Namen: eigene Abzeichen mit Fortschritt und neuen seit dem letzten Mal. Mit Namen: die eines anderen Kontos
create or replace function public.moki_badges(p_token text, p_name text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid; v jsonb; nw jsonb := '[]'::jsonb;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  b := case when p_name is null then a else public.moki_acc_named(p_name) end; if b is null then return jsonb_build_object('err', 'name'); end if;
  if b = a then v := public.moki_badge_calc(a); end if;
  if p_name is null then
    with u as (update public.moki_badge set told = true where acc = a and not told returning id) select coalesce(jsonb_agg(id), '[]'::jsonb) into nw from u;
  end if;
  return jsonb_build_object('ok', true, 'b', coalesce((select jsonb_object_agg(id, (extract(epoch from at) * 1000)::bigint) from public.moki_badge where acc = b), '{}'::jsonb),
    'show', (select to_jsonb(badge_show) from public.moki_acc where id = b), 'v', v, 'new', nw);
end $$;
create or replace function public.moki_badge_show(p_token text, p_ids text[]) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token);
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if coalesce(cardinality(p_ids), 0) > 4 or exists (select 1 from unnest(p_ids) x where not exists (select 1 from public.moki_badge where acc = a and id = x)) then return jsonb_build_object('err', 'badge'); end if;
  update public.moki_acc set badge_show = coalesce(p_ids, '{}') where id = a; return jsonb_build_object('ok', true);
end $$;
-- Reaktion auf eine Nachricht des anderen (leer = weg)
create or replace function public.moki_chat_react(p_token text, p_name text, p_id bigint, p_r text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name);
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  if b is null or not public.moki_are_friends(a, b) then return jsonb_build_object('err', 'friend'); end if;
  if exists (select 1 from public.moki_chat_lock where acc = a and until > now()) then return jsonb_build_object('err', 'lock'); end if;
  if coalesce(p_r, '') not in ('', 'herz', 'lach', 'daumen', 'wow', 'feuer', 'traurig') then return jsonb_build_object('err', 'rx'); end if;
  update public.moki_msg set rx = nullif(p_r, '') where id = p_id and lo = least(a, b) and hi = greatest(a, b) and frm = b;
  if not found then return jsonb_build_object('err', 'gone'); end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.moki_badge_vals(uuid), public.moki_badge_calc(uuid) from public, anon, authenticated;
grant execute on function public.moki_badges(text, text), public.moki_badge_show(text, text[]), public.moki_chat_react(text, text, bigint, text) to anon;
do $do$ declare s text; n text; begin
  s := pg_get_functiondef('public.moki_chat_get(text,text,bigint)'::regprocedure);
  if s not like '%''rx''%' then
    n := replace(s, $a$'msgs', r, 'lock'$a$, $b$'msgs', r, 'rx', (select coalesce(jsonb_object_agg(q.id, q.rx), '{}'::jsonb) from (select id, rx from public.moki_msg where lo = least(a, b) and hi = greatest(a, b) order by id desc limit 200) q where q.rx is not null), 'lock'$b$);
    if n = s then raise exception 'moki_chat_get'; end if; execute n;
  end if;
  s := pg_get_functiondef('public.moki_stats_push(text,jsonb,integer,integer)'::regprocedure);   -- mehr Spiele merken, sonst zaehlen die Entdecker-Abzeichen nicht
  if s not like '%> 400%' then
    n := replace(replace(s, 'jsonb_object_keys(gs)) > 40', 'jsonb_object_keys(gs)) > 400'), 'desc limit 30', 'desc limit 300'); if n = s then raise exception 'moki_stats_push'; end if; execute n;
  end if;
end $do$;
select public.moki_badge_calc(id) from public.moki_acc;
