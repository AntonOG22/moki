-- Eigene Profilbilder. Ablauf: Browser schneidet zu -> Edge Function "moki-photo" (supabase/functions/moki-photo) prueft Konto und Grenzen,
-- laesst das Bild von Groq pruefen und legt es erst danach oeffentlich ab. Der Groq-Schluessel liegt nur im Vault (Name: groq_key).
create table if not exists public.moki_photo (id text primary key, acc uuid not null unique references public.moki_acc(id) on delete cascade, seen text, created timestamptz not null default now());
create table if not exists public.moki_photo_try (id bigint generated always as identity primary key, acc uuid not null references public.moki_acc(id) on delete cascade, state text not null default 'pending', reason text, seen text, created timestamptz not null default now());
create index if not exists moki_photo_try_acc on public.moki_photo_try(acc, created desc);
create table if not exists public.moki_photo_agree (acc uuid primary key references public.moki_acc(id) on delete cascade, v text not null, at timestamptz not null default now());
create table if not exists public.moki_photo_trash (id text primary key, at timestamptz not null default now());
create table if not exists public.moki_photo_block (acc uuid primary key references public.moki_acc(id) on delete cascade, at timestamptz not null default now());
alter table public.moki_photo enable row level security; alter table public.moki_photo_try enable row level security; alter table public.moki_photo_agree enable row level security;
alter table public.moki_photo_trash enable row level security; alter table public.moki_photo_block enable row level security;
revoke all on public.moki_photo, public.moki_photo_try, public.moki_photo_agree, public.moki_photo_trash, public.moki_photo_block from anon, authenticated;
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('moki-photos', 'moki-photos', true, 300000, array['image/jpeg']) on conflict (id) do nothing;

-- geloeschte Bilder (auch bei Kontoloeschung) merken, damit die Edge Function die Datei wegwirft
create or replace function public.moki_photo_gone() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  insert into public.moki_photo_trash(id) values (old.id) on conflict do nothing;
  update public.moki_acc set avatar = '' where id = old.acc and avatar = 'p:' || old.id;
  return null;
end $$;
drop trigger if exists moki_photo_gone on public.moki_photo;
create trigger moki_photo_gone after delete on public.moki_photo for each row execute function public.moki_photo_gone();

create or replace function public.moki_photo_begin(p_token text, p_agree boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); n int; no int; t bigint;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  if exists (select 1 from public.moki_photo_block where acc = a) then return jsonb_build_object('err', 'blocked'); end if;
  perform pg_advisory_xact_lock(hashtextextended(a::text, 11));
  if p_agree then insert into public.moki_photo_agree(acc, v) values (a, '2026-12-22') on conflict (acc) do update set v = excluded.v, at = now(); end if;
  if not exists (select 1 from public.moki_photo_agree where acc = a and v = '2026-12-22') then return jsonb_build_object('err', 'agree'); end if;
  delete from public.moki_photo_try where acc = a and state = 'pending' and created < now() - interval '70 seconds';
  if exists (select 1 from public.moki_photo_try where acc = a and state = 'pending') then return jsonb_build_object('err', 'busy'); end if;
  select count(*), count(*) filter (where state = 'no') into n, no from public.moki_photo_try where acc = a and created > now() - interval '24 hours';
  if no >= 4 then return jsonb_build_object('err', 'toomany'); end if;
  if n >= 8 then return jsonb_build_object('err', 'limit'); end if;
  insert into public.moki_photo_try(acc) values (a) returning id into t;
  return jsonb_build_object('ok', true, 'try', t);
end $$;
create or replace function public.moki_photo_end(p_try bigint, p_state text, p_reason text, p_seen text, p_photo text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid;
begin
  if p_state = 'err' then delete from public.moki_photo_try where id = p_try and state = 'pending'; return jsonb_build_object('ok', true); end if;
  update public.moki_photo_try set state = p_state, reason = left(p_reason, 40), seen = left(p_seen, 160) where id = p_try and state = 'pending' returning acc into a;
  if a is null then return jsonb_build_object('err', 'gone'); end if;
  if p_state = 'ok' then
    delete from public.moki_photo where acc = a;
    insert into public.moki_photo(id, acc, seen) values (p_photo, a, left(p_seen, 160));
    update public.moki_acc set avatar = 'p:' || p_photo where id = a;
  end if;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.moki_photo_drop(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token);
begin if a is null then return jsonb_build_object('err', 'session'); end if; delete from public.moki_photo where acc = a; return jsonb_build_object('ok', true); end $$;
create or replace function public.moki_photo_key() returns text language sql stable security definer set search_path to '' as $$ select decrypted_secret from vault.decrypted_secrets where name = 'groq_key' limit 1 $$;
create or replace function public.moki_photo_sweep(p_done text[]) returns text[] language plpgsql security definer set search_path to '' as $$
begin delete from public.moki_photo_trash where id = any(coalesce(p_done, '{}')); return array(select id from public.moki_photo_trash order by at limit 50); end $$;
revoke all on function public.moki_photo_gone(), public.moki_photo_begin(text, boolean), public.moki_photo_end(bigint, text, text, text, text), public.moki_photo_key(), public.moki_photo_sweep(text[]) from public, anon, authenticated;
grant execute on function public.moki_photo_begin(text, boolean), public.moki_photo_end(bigint, text, text, text, text), public.moki_photo_key(), public.moki_photo_sweep(text[]) to service_role;

create or replace function public.moki_photo_state(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token);
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  return jsonb_build_object('ok', true, 'id', (select id from public.moki_photo where acc = a), 'agreed', exists (select 1 from public.moki_photo_agree where acc = a and v = '2026-12-22'), 'blocked', exists (select 1 from public.moki_photo_block where acc = a));
end $$;
-- Admin: Bilder ansehen, loeschen, weitere Uploads sperren
create or replace function public.moki_admin_photos(p_admin text) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  return jsonb_build_object('photos', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', m.name, 'seen', p.seen, 'z', p.created) order by p.created desc), '[]'::jsonb) from (select * from public.moki_photo order by created desc limit 200) p join public.moki_acc m on m.id = p.acc),
    'no', (select coalesce(jsonb_agg(jsonb_build_object('name', m.name, 'reason', t.reason, 'seen', t.seen, 'z', t.created) order by t.id desc), '[]'::jsonb) from (select * from public.moki_photo_try where state = 'no' order by id desc limit 60) t join public.moki_acc m on m.id = t.acc),
    'blocked', (select coalesce(jsonb_agg(m.name order by m.name), '[]'::jsonb) from public.moki_photo_block b join public.moki_acc m on m.id = b.acc));
end $$;
create or replace function public.moki_admin_photo_set(p_admin text, p_name text, p_act text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid;
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  a := public.moki_acc_named(p_name); if a is null then return jsonb_build_object('err', 'name'); end if;
  if p_act in ('del', 'block') then delete from public.moki_photo where acc = a; end if;
  if p_act = 'block' then insert into public.moki_photo_block(acc) values (a) on conflict do nothing; elsif p_act = 'unblock' then delete from public.moki_photo_block where acc = a; end if;
  return jsonb_build_object('ok', true);
end $$;
do $do$
declare s text := pg_get_functiondef('public.moki_profile_set(text,text,text,text,text,text)'::regprocedure); n text;
begin
  n := replace(s, 'if char_length(av) > 8 or', $x$if av like 'p:%' then
    if not exists (select 1 from public.moki_photo where acc = a and av = 'p:' || id) then return jsonb_build_object('err', 'avatar'); end if;
  elsif char_length(av) > 8 or$x$);
  if n = s then raise exception 'moki_profile_set sieht anders aus als erwartet'; end if; execute n;
end $do$;
-- Anderes Bild oder Symbol gewaehlt: das alte Foto wird sofort geloescht (die Datei raeumt die Edge Function weg).
do $do$
declare s text := pg_get_functiondef('public.moki_profile_set(text,text,text,text,text,text)'::regprocedure); n text;
begin
  n := replace(s, '  update public.moki_acc set bio = b, avatar = av,', '  if av not like ''p:%'' then delete from public.moki_photo where acc = a; end if;   -- anderes Bild gewaehlt: altes Foto weg
  update public.moki_acc set bio = b, avatar = av,');
  if n = s then raise exception 'moki_profile_set sieht anders aus als erwartet'; end if; execute n;
  s := pg_get_functiondef('public.moki_photo_end(bigint,text,text,text,text)'::regprocedure);
  n := replace(s, 'seen = left(p_seen, 160) where', 'seen = case when p_state = ''no'' then left(p_seen, 160) end where');
  n := replace(n, '  if p_state = ''ok'' then', '  delete from public.moki_photo_try where created < now() - interval ''30 days'';
  if p_state = ''ok'' then');
  if n = s then raise exception 'moki_photo_end sieht anders aus als erwartet'; end if; execute n;
end $do$;
