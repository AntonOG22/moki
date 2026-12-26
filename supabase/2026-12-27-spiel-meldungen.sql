-- Spiele melden und Antworten vom offiziellen Moki-Konto. Melden kann nur, wer angemeldet ist.
create table if not exists public.moki_meldung (
  id bigint generated always as identity primary key,
  acc uuid not null references public.moki_acc(id) on delete cascade,
  game text not null check (game ~ '^[a-z0-9-]{1,60}$'), titel text not null check (char_length(titel) between 1 and 80),
  art text not null check (art in ('laden','haengt','steuerung','ton','stand','belohnung','inhalt','anderes')),
  was text check (char_length(was) <= 60), txt text check (char_length(txt) <= 500), geraet text check (char_length(geraet) <= 120),
  cid text, status text not null default 'neu' check (status in ('neu','arbeit','fertig')), created timestamptz not null default now(), fertig_am timestamptz);
create unique index if not exists moki_meldung_cid on public.moki_meldung(acc, cid) where cid is not null;
create index if not exists moki_meldung_acc on public.moki_meldung(acc, created desc);
create index if not exists moki_meldung_offen on public.moki_meldung(status, id desc);
create table if not exists public.moki_post (
  id bigint generated always as identity primary key,
  acc uuid not null references public.moki_acc(id) on delete cascade, meldung bigint not null references public.moki_meldung(id) on delete cascade,
  auto boolean not null default false, txt text not null check (char_length(txt) between 1 and 1000), created timestamptz not null default now(), seen boolean not null default false);
create index if not exists moki_post_acc on public.moki_post(acc, id desc);
create index if not exists moki_post_meldung on public.moki_post(meldung);
alter table public.moki_meldung enable row level security; alter table public.moki_post enable row level security;
revoke all on public.moki_meldung, public.moki_post from anon, authenticated;

create or replace function public.moki_meldung_neu(p_token text, p_game text, p_titel text, p_art text, p_was text, p_txt text, p_geraet text, p_cid text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare a uuid := public.moki_acc_of(p_token); n bigint; cd text := case when p_cid ~ '^[a-z0-9-]{8,40}$' then p_cid end;
  sauber constant text := '[[:cntrl:]]';
  t text := nullif(btrim(left(regexp_replace(coalesce(p_txt, ''), sauber, ' ', 'g'), 500)), '');
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  if coalesce(p_game, '') !~ '^[a-z0-9-]{1,60}$' or coalesce(p_art, '') not in ('laden','haengt','steuerung','ton','stand','belohnung','inhalt','anderes') then return jsonb_build_object('err', 'bad'); end if;
  if p_art = 'anderes' and t is null then return jsonb_build_object('err', 'txt'); end if;
  perform pg_advisory_xact_lock(hashtextextended(a::text, 11));
  if cd is not null then select id into n from public.moki_meldung where acc = a and cid = cd; if found then return jsonb_build_object('ok', true, 'id', n); end if; end if;
  if exists (select 1 from public.moki_meldung where acc = a and game = p_game and art = p_art and status <> 'fertig' and created > now() - interval '1 day') then return jsonb_build_object('err', 'schon'); end if;
  if (select count(*) from public.moki_meldung where acc = a and created > now() - interval '1 hour') >= 5
    or (select count(*) from public.moki_meldung where acc = a and created > now() - interval '1 day') >= 15 then return jsonb_build_object('err', 'limit'); end if;
  insert into public.moki_meldung(acc, game, titel, art, was, txt, geraet, cid)
    values (a, p_game, coalesce(nullif(btrim(left(regexp_replace(coalesce(p_titel, ''), sauber, ' ', 'g'), 80)), ''), p_game), p_art, nullif(btrim(left(regexp_replace(coalesce(p_was, ''), sauber, ' ', 'g'), 60)), ''), t, nullif(btrim(left(regexp_replace(coalesce(p_geraet, ''), sauber, ' ', 'g'), 120)), ''), cd) returning id into n;
  insert into public.moki_post(acc, meldung, auto, txt) values (a, n, true, 'Danke, deine Meldung ist angekommen. Wir schauen uns das an und schreiben dir hier, sobald es etwas Neues gibt.');
  return jsonb_build_object('ok', true, 'id', n);
end $$;

create or replace function public.moki_post_get(p_token text, p_seen boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare a uuid := public.moki_acc_of(p_token); m jsonb; r jsonb; u int;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if coalesce(p_seen, false) then update public.moki_post set seen = true where acc = a and not seen; end if;
  select count(*) into u from public.moki_post where acc = a and not seen;
  select coalesce(jsonb_agg(jsonb_build_object('i', q.id, 'r', q.meldung, 'a', q.auto, 't', q.txt, 'z', (extract(epoch from q.created) * 1000)::bigint) order by q.id), '[]'::jsonb) into m from (select * from public.moki_post where acc = a order by id desc limit 80) q;
  select coalesce(jsonb_object_agg(q.id, jsonb_build_object('g', q.game, 'n', q.titel, 'a', q.art, 'w', q.was, 't', q.txt, 's', q.status, 'z', (extract(epoch from q.created) * 1000)::bigint)), '{}'::jsonb) into r
    from public.moki_meldung q where q.acc = a and q.id in (select (x ->> 'r')::bigint from jsonb_array_elements(m) x);
  return jsonb_build_object('ok', true, 'un', u, 'm', m, 'r', r);
end $$;

create or replace function public.moki_admin_meldungen(p_admin text, p_alle boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  return jsonb_build_object('offen', (select count(*) from public.moki_meldung where status <> 'fertig'), 'neu', (select count(*) from public.moki_meldung where status = 'neu'), 'alle', (select count(*) from public.moki_meldung),
    'l', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'name', a.name, 'game', q.game, 'titel', q.titel, 'art', q.art, 'was', q.was, 'txt', q.txt, 'geraet', q.geraet, 'status', q.status, 'z', q.created,
      'gleich', (select count(distinct o.acc) from public.moki_meldung o where o.game = q.game and o.acc <> q.acc and o.status <> 'fertig'),
      'gelesen', not exists (select 1 from public.moki_post s where s.meldung = q.id and not s.auto and not s.seen),
      'post', (select coalesce(jsonb_agg(jsonb_build_object('t', s.txt, 'auto', s.auto, 'z', s.created, 'seen', s.seen) order by s.id), '[]'::jsonb) from public.moki_post s where s.meldung = q.id)) order by q.status = 'fertig', q.id desc), '[]'::jsonb)
      from (select * from public.moki_meldung where p_alle or status <> 'fertig' order by status = 'fertig', id desc limit 150) q join public.moki_acc a on a.id = q.acc));
end $$;

create or replace function public.moki_admin_meldung_act(p_admin text, p_id bigint, p_txt text, p_status text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare q public.moki_meldung%rowtype; t text := nullif(btrim(replace(coalesce(p_txt, ''), E'\r', '')), '');
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  if p_status is not null and p_status not in ('neu','arbeit','fertig') then return jsonb_build_object('err', 'bad'); end if;
  if char_length(coalesce(t, '')) > 1000 then return jsonb_build_object('err', 'len'); end if;
  if t is null and p_status is null then return jsonb_build_object('err', 'leer'); end if;
  select * into q from public.moki_meldung where id = p_id for update; if not found then return jsonb_build_object('err', 'weg'); end if;
  if t is not null then insert into public.moki_post(acc, meldung, txt) values (q.acc, q.id, t); end if;
  update public.moki_meldung set status = coalesce(p_status, case when status = 'neu' then 'arbeit' else status end), fertig_am = case when p_status = 'fertig' then now() end where id = q.id;
  return jsonb_build_object('ok', true, 'name', (select name from public.moki_acc where id = q.acc), 'titel', q.titel);
end $$;
revoke all on function public.moki_meldung_neu(text, text, text, text, text, text, text, text), public.moki_post_get(text, boolean), public.moki_admin_meldungen(text, boolean), public.moki_admin_meldung_act(text, bigint, text, text) from public;
grant execute on function public.moki_meldung_neu(text, text, text, text, text, text, text, text), public.moki_post_get(text, boolean), public.moki_admin_meldungen(text, boolean), public.moki_admin_meldung_act(text, bigint, text, text) to anon, authenticated;

-- Niemand darf sich als offizielles Moki-Konto ausgeben (die Anmeldung meldet dann "Name vergeben")
create or replace function public.moki_name_schutz() returns trigger language plpgsql set search_path = '' as $$
begin
  if regexp_replace(translate(lower(new.name), '0134', 'oiea'), '[^a-zäöüß]', '', 'g') ~ '^(das|the|real|echtes?)?moki(team|support|admin|hilfe|official|offiziell|bot|konto)?$' then raise exception 'vergeben' using errcode = 'unique_violation'; end if;
  return new;
end $$;
drop trigger if exists moki_name_schutz on public.moki_acc;
create trigger moki_name_schutz before insert or update of name on public.moki_acc for each row execute function public.moki_name_schutz();
