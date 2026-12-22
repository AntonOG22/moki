-- Chat-Moderation (laeuft auf dem Server, kann im Browser nicht umgangen werden) und taegliche Serie fuer die Bestenliste.

-- ---------- Tabellen ----------
create table if not exists public.moki_mod_word (
  word text not null, kind text not null check (kind in ('hass', 'drohung', 'sex', 'beleidigung')),
  -- w = ganzes Wort, p = Wortanfang, s = ueberall (auch ueber Leerzeichen hinweg), r = fertiges Muster
  mode text not null default 'w' check (mode in ('w', 'p', 's', 'r')), pat text not null, primary key (word, mode));
create table if not exists public.moki_mod_log (
  id bigint generated always as identity primary key, acc uuid not null references public.moki_acc(id) on delete cascade,
  other uuid references public.moki_acc(id) on delete set null, kind text not null, pts int not null default 0, txt text, created timestamptz not null default now());
create index if not exists moki_mod_log_acc on public.moki_mod_log(acc, created desc);
create index if not exists moki_mod_log_other on public.moki_mod_log(other);
create table if not exists public.moki_chat_lock (acc uuid primary key references public.moki_acc(id) on delete cascade, until timestamptz not null, why text);
create table if not exists public.moki_streak (
  acc uuid primary key references public.moki_acc(id) on delete cascade, cur int not null default 0, best int not null default 0,
  last date not null, since timestamptz not null default now(), days date[] not null default '{}');
create index if not exists moki_streak_top on public.moki_streak(last, cur desc);
alter table public.moki_report add column if not exists why text, add column if not exists auto boolean not null default false;
alter table public.moki_mod_word enable row level security;
alter table public.moki_mod_log enable row level security;
alter table public.moki_chat_lock enable row level security;
alter table public.moki_streak enable row level security;
revoke all on public.moki_mod_word, public.moki_mod_log, public.moki_chat_lock, public.moki_streak from anon, authenticated;

-- ---------- Wortliste: aus "hure" wird "h+u+r+e+", damit gedehnte Schreibweisen mit treffen ----------
create or replace function public.moki_mod_pat() returns trigger language plpgsql set search_path to '' as $$
begin
  if new.mode = 'r' then new.pat := new.word; return new; end if;
  new.pat := replace(regexp_replace(new.word, '([a-z])', '\1+', 'g'), ' ', ' +');
  if new.mode in ('w', 'p') then new.pat := '\m' || new.pat; end if;
  if new.mode = 'w' then new.pat := new.pat || '\M'; end if;
  return new;
end $$;
drop trigger if exists moki_mod_pat on public.moki_mod_word;
create trigger moki_mod_pat before insert or update on public.moki_mod_word for each row execute function public.moki_mod_pat();

insert into public.moki_mod_word(word, kind, mode, pat)
select w, k, m, '' from (
  select unnest(array['neger','negern','nigga','niggas','nigaz','mongo','transe','transen','vergast','vergasen','ngger','ngga']) w, 'hass' k, 'w' m
  union all select unnest(array['nigger','kanak','spast','retard','faggot','untermensch']), 'hass', 'p'
  union all select unnest(array['schwuchtel','judensau','judenschwein','saujude','drecksjude','heilhitler','siegheil','scheissauslaender','scheissjude']), 'hass', 's'
  union all select unnest(array['kys','kill yourself','geh sterben','geh verrecken','verrecke','verreck','stirb endlich','haeng dich auf','erhaeng dich','bring dich um','bringt euch um','schlitz dich auf']), 'drohung', 'w'
  union all select unnest(array[
    '\m(ich|wir)\M.{0,20}\m(bring|bringe|bringen|mach|mache|stech|steche|schlag|schlage|pruegel|pruegele)\M.{0,12}\m(dich|euch)\M.{0,12}\m(um|kalt|ab|tot|krankenhausreif)\M',
    '\m(ich|wir)\M.{0,12}\mtoete(n)?\M.{0,6}\m(dich|euch|deine)\M', '\mich weiss wo du wohnst\M', '\m(du|dich) sollst? (sterben|verrecken)\M', '\mbring (dich|di) (doch )?(endlich |mal )?um\M']), 'drohung', 'r'
  union all select unnest(array['sex','nude','nudes','muschi','bumsen','horny','milf','dildo','gangbang']), 'sex', 'w'
  union all select unnest(array['porn','titten','penis','vagina','sperma','hentai','onlyfans','orgasmus','masturbier','selbstbefriedig','sexting','sexbild','sexvideo','paedo']), 'sex', 'p'
  union all select unnest(array['blowjob','dickpic','schwanzbild','nacktbild','nacktfoto','nacktvideo','nacktpic','vergewaltig']), 'sex', 's'
  union all select unnest(array['\m(schick|sende|zeig)\M.{0,30}\m(nackt|nackte|nacktes|unterwaesche|brueste|koerper)\M', '\mzieh dich (mal |doch )?aus\M', '\m(bist|bin) (du )?(gerade )?nackt\M', '\mnackt.{0,8}\m(bild|bilder|foto|fotos|video|pic|pics)\M']), 'sex', 'r'
  union all select unnest(array['hure','huren','hre','huso','husos','nutte','nutten','schlampe','schlampen','fotze','fotzen','fotz','wixe','hdf','bitch','bitches','cunt','cunts','slut','whore','pussy','amk','kurwa','blyat','cyka','fck dich','fuck you','fuck u','fuck off','halt die fresse','halt deine fresse','halt fresse']), 'beleidigung', 'w'
  union all select unnest(array['hurens','hurns','fick','gefickt','abgefickt','wichs','wixer','wichser','bastard','verpiss','pisser','drecksau','dreckssau','drecksack','motherfuck','asshole','dickhead','siktir','sikerim','orospu','yarrak','yarak','sharmuta','scharmuta','kusomak','kusemak','misgeburt','fcken','fickn','wchser']), 'beleidigung', 'p'
  union all select unnest(array['hurensohn','hrensohn','arschloch','arschlch','arschgesicht','arschgeige','missgeburt','schwanzlutsch','hundesohn','wichser']), 'beleidigung', 's'
  union all select unnest(array['\m(du|bist|ihr|seid|so|voll|wie)\M.{0,12}\mbehindert(er|e)?\M']), 'beleidigung', 'r') x
on conflict (word, mode) do nothing;

-- ---------- Text vereinheitlichen ----------
-- Umlaute, Akzente, kyrillische Doppelgaenger, Zahlen statt Buchstaben (h4ll0), Punkte und Sternchen im Wort, g e s p e r r t.
create or replace function public.moki_mod_forms(t text) returns text language plpgsql immutable set search_path to '' as $$
declare x text := lower(normalize(coalesce(t, ''), NFKC)); l text; a text; b text; c text;
begin
  x := replace(replace(replace(replace(x, 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'), 'ß', 'ss');
  x := regexp_replace(normalize(x, NFKD), U&'[\0300-\036F\200B-\200F\2060\FEFF\00AD]', '', 'g');
  x := translate(x, 'авекмнорстухіјѕωαεοιрɪ', 'abekmhopctyxijswaeoipi');
  l := regexp_replace(x, '!(?=[a-z])', 'i', 'g');
  l := translate(l, '0134578@$€', 'oieastbase');
  a := regexp_replace(l, '[^a-z]+', ' ', 'g');
  b := regexp_replace(regexp_replace(l, '\s+', ' ', 'g'), '[^a-z ]+', '', 'g');
  c := regexp_replace(x, '[^a-z]+', ' ', 'g');
  x := a || ' . ' || b || ' . ' || c;
  -- einzelne Buchstaben zusammenziehen: "h u r e"
  return x || ' . ' || regexp_replace(a, '(?<![a-z])([a-z]) (?=[a-z](?![a-z]))', '\1', 'g');
end $$;

-- Ergebnis: null (alles gut) oder hass | drohung | sex | beleidigung | privat | link
create or replace function public.moki_mod_check(t text) returns text language plpgsql stable security definer set search_path to '' as $$
declare f text := public.moki_mod_forms(t); d text; k text; r text := lower(coalesce(t, ''));
begin
  d := replace(split_part(f, ' . ', 1), ' ', '');
  select w.kind into k from public.moki_mod_word w where f ~ w.pat or (w.mode = 's' and d ~ w.pat)
    order by array_position(array['drohung', 'hass', 'sex', 'beleidigung'], w.kind) limit 1;
  if k is not null then return k; end if;
  if position('🖕' in r) > 0 then return 'beleidigung'; end if;
  if r ~ '[a-z0-9._%+-]+\s?(@|\(at\)|\[at\])\s?[a-z0-9-]+\s?(\.|punkt|\(dot\))\s?[a-z]{2,}' then return 'privat'; end if;
  r := regexp_replace(r, '\m[0-9]{1,2}\.\s?[0-9]{1,2}\.(\s?(19|20)?[0-9]{2})?|\m[0-9]{1,2}:[0-9]{2}', ' x ', 'g');   -- Datum und Uhrzeit sind keine Telefonnummer
  if regexp_replace(r, '[\s/().\-]', '', 'g') ~ '(^|[^0-9])(\+[1-9]|00[1-9]|0[1-9])[0-9]{7,13}([^0-9]|$)' then return 'privat'; end if;
  if r ~ '\m([a-zäöüß-]{3,}(str\.|straße|strasse|gasse|allee|weg)|[a-zäöüß-]{3,} (str\.|straße|strasse|allee))\s*[0-9]{1,4}\s?[a-z]?\M' then return 'privat'; end if;
  r := replace(replace(r, 'https://mokiorg.netlify.app', ''), 'mokiorg.netlify.app', '');
  if r ~ '(https?:|www\.|\m[a-z0-9][a-z0-9-]+\s?(\.|\(dot\)|\mpunkt\M|\mdot\M)\s?(com|net|gg|xyz|tk|ru)\M|\m[a-z0-9][a-z0-9-]+\.(de|org|io|tv|shop|info|site|eu|ch)\M|\m[a-z0-9][a-z0-9-]+\.(me|co|at|to|ly|link|online|app)/)' then return 'link'; end if;
  return null;
end $$;

-- Jemand schreibt, dass es ihm schlecht geht: nichts sperren, Hilfe zeigen
create or replace function public.moki_mod_help(t text) returns boolean language sql immutable set search_path to '' as $$
  select public.moki_mod_forms(t) ~ '\m(ich (will|moechte|mag|kann) (einfach )?(nicht mehr leben|nicht mehr weiterleben|sterben|tot sein)|(ich|mich)\M.{0,20}\m(mich )?(umbringen|umzubringen|selbst toeten)|ich bringe? mich (bald |heute |jetzt |noch )?um|ich ritze? mich|mich (zu )?ritzen|selbstmordgedanken|suizidgedanken|suizid|selbstmord)\M' $$;

-- Anzeichen dafuer, dass jemand ein Kind aushorcht. Ein Zeichen allein ist harmlos, erst die Mischung zaehlt.
create or replace function public.moki_mod_signs(t text) returns text[] language sql immutable set search_path to '' as $$
  select array_remove(array[
    case when f ~ '\m(sag|erzaehl|zeig)\M.{0,25}\m(niemand|niemandem|keinem|keiner|nicht deinen eltern|nicht deiner mutter)\M|\munser (kleines )?geheimnis\M|\m(loesch|loesche) (den chat|die nachrichten|das danach)\M' then 'geheim' end,
    case when f ~ '\m(schick|sende|zeig|mach)\M.{0,25}\m(bild|foto|fotos|bilder|pic|selfie|video)\M.{0,12}\m(von dir|dir)\M|\mwie siehst du aus\M' then 'foto' end,
    case when f ~ '\mbist du (gerade |grad )?(allein|alleine)\M|\m(sind|wann sind) deine eltern\M.{0,12}\m(da|weg|zuhause|zu hause)\M' then 'allein' end,
    case when f ~ '\mwie alt bist du\M|\mbist du schon (zwoelf|dreizehn|vierzehn)\M' then 'alter' end,
    case when f ~ '\mwo wohnst du\M|\m(auf|in) welche(r)? schule\M|\mdeine adresse\M' then 'ort' end,
    case when f ~ '\m(wollen wir uns|lass uns|koennen wir uns) .{0,20}\mtreffen\M|\mich hole? dich ab\M' then 'treffen' end,
    case when f ~ '\m(hast du|gib mir|schreib mir auf|lass auf)\M.{0,20}\m(whatsapp|snap|snapchat|insta|instagram|telegram|discord|tiktok|nummer)\M' then 'andere app' end], null)
  from (select public.moki_mod_forms(t) f) x $$;

create or replace function public.moki_mod_snap(a uuid, b uuid, about uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('von', case when q.frm = about then 'gemeldet' else 'melder' end, 't', q.txt, 'g', q.game, 'z', q.created) order by q.id), '[]'::jsonb)
    from (select * from public.moki_msg where lo = least(a, b) and hi = greatest(a, b) order by id desc limit 40) q $$;

-- Verstoss merken; ab 4 Punkten in 24 Stunden Chat-Pause: 10 Minuten, dann 1 Stunde, dann 1 Tag. Ab 8 Punkten Meldung an den Admin.
create or replace function public.moki_mod_hit(a uuid, b uuid, k text, t text) returns timestamptz language plpgsql security definer set search_path to '' as $$
declare p int := case k when 'drohung' then 4 when 'hass' then 3 when 'sex' then 2 when 'beleidigung' then 1 when 'spam' then 1 else 0 end; s int; u timestamptz; n bigint;
begin
  insert into public.moki_mod_log(acc, other, kind, pts, txt) values (a, b, k, p, left(t, 300)) returning id into n;
  if n % 50 = 0 then delete from public.moki_mod_log where created < now() - interval '90 days'; end if;
  if p = 0 then return null; end if;
  select sum(pts) into s from public.moki_mod_log where acc = a and created > now() - interval '24 hours';
  if s < 4 then return null; end if;
  u := now() + case when s >= 12 then interval '1 day' when s >= 8 then interval '1 hour' else interval '10 minutes' end;
  insert into public.moki_chat_lock(acc, until, why) values (a, u, k) on conflict (acc) do update set until = greatest(public.moki_chat_lock.until, excluded.until), why = excluded.why;
  if s >= 8 and not exists (select 1 from public.moki_report where about_acc = a and auto and created > now() - interval '1 day') then
    insert into public.moki_report(by_name, about_name, about_acc, msgs, why, auto)
      select 'Automatik', name, id, (select jsonb_agg(jsonb_build_object('von', 'gemeldet', 't', l.txt, 'art', l.kind, 'z', l.created) order by l.id) from public.moki_mod_log l where l.acc = a and l.created > now() - interval '24 hours'), 'Mehrere Verstöße', true from public.moki_acc where id = a;
  end if;
  return u;
end $$;
revoke all on function public.moki_mod_pat(), public.moki_mod_forms(text), public.moki_mod_check(text), public.moki_mod_help(text), public.moki_mod_signs(text), public.moki_mod_snap(uuid, uuid, uuid), public.moki_mod_hit(uuid, uuid, text, text) from public, anon, authenticated;

-- ---------- Senden mit Pruefung ----------
create or replace function public.moki_chat_send(p_token text, p_name text, p_txt text default null, p_game text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name); l uuid; h uuid; n bigint; k text; u timestamptz; j text; sg text[];
  t text := nullif(btrim(regexp_replace(coalesce(p_txt, ''), '[[:cntrl:]]', ' ', 'g')), ''); g text := case when p_game ~ '^[a-z0-9-]{1,60}$' then p_game end;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  if b is null or not public.moki_are_friends(a, b) then return jsonb_build_object('err', 'friend'); end if;
  if g is not null then t := null; end if;
  if (t is null and g is null) or char_length(coalesce(t, '')) > 300 then return jsonb_build_object('err', 'len'); end if;
  perform pg_advisory_xact_lock(hashtextextended(a::text, 7));
  select until into u from public.moki_chat_lock where acc = a and until > now();
  if found then return jsonb_build_object('err', 'lock', 'until', (extract(epoch from u) * 1000)::bigint); end if;
  if (select count(*) from public.moki_msg where frm = a and created > now() - interval '1 minute') >= 20
    or (select count(*) from public.moki_msg where frm = a and created > now() - interval '1 day') >= 1000 then return jsonb_build_object('err', 'limit'); end if;
  l := least(a, b); h := greatest(a, b);
  if t is not null then
    k := public.moki_mod_check(t);
    -- Wort auf mehrere kurze Nachrichten verteilt
    if k is null and char_length(t) <= 5 then
      select string_agg(q.txt, '' order by q.id) into j from (select id, txt from public.moki_msg where lo = l and hi = h and frm = a and txt is not null and char_length(txt) <= 5 and created > now() - interval '90 seconds' order by id desc limit 12) q;
      if j is not null then k := public.moki_mod_check(j || t); if k in ('link', 'privat') and (j || t) !~ '[0-9]{4}' then k := null; end if; end if;
    end if;
    if k is null and char_length(t) > 2 and (select count(*) from public.moki_msg where lo = l and hi = h and frm = a and lower(txt) = lower(t) and created > now() - interval '2 minutes') >= 3 then k := 'spam'; end if;
    if k is not null then
      u := public.moki_mod_hit(a, b, k, t);
      return jsonb_build_object('err', 'mod', 'kind', k, 'until', (extract(epoch from u) * 1000)::bigint);
    end if;
  end if;
  insert into public.moki_msg(lo, hi, frm, txt, game) values (l, h, a, t, g) returning id into n;
  if n % 20 = 0 then delete from public.moki_msg where lo = l and hi = h and id < (select min(id) from (select id from public.moki_msg where lo = l and hi = h order by id desc limit 200) k2); end if;
  if t is not null and cardinality(public.moki_mod_signs(t)) > 0 then
    select array_agg(distinct s) into sg from (select unnest(public.moki_mod_signs(q.txt)) s from (select txt from public.moki_msg where lo = l and hi = h and frm = a and txt is not null and created > now() - interval '7 days' order by id desc limit 100) q) z;
    if cardinality(sg) >= 3 and sg && array['geheim', 'foto', 'allein'] and not exists (select 1 from public.moki_mod_log where acc = a and other = b and kind = 'muster' and created > now() - interval '7 days') then
      insert into public.moki_mod_log(acc, other, kind, txt) values (a, b, 'muster', array_to_string(sg, ', '));
      insert into public.moki_report(by_name, about_name, about_acc, msgs, why, auto) select 'Automatik', name, id, public.moki_mod_snap(a, b, a), 'Auffällige Fragen: ' || array_to_string(sg, ', '), true from public.moki_acc where id = a;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'i', n, 'help', t is not null and public.moki_mod_help(t));
end $$;

-- dazu: eigene Chat-Pause und Hinweis fuer den Empfaenger bei auffaelligen Fragen
create or replace function public.moki_chat_get(p_token text, p_name text, p_after bigint default 0) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name); r jsonb;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if b is null or not public.moki_are_friends(a, b) then return jsonb_build_object('err', 'friend'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('i', q.id, 'me', q.frm = a, 't', q.txt, 'g', q.game, 'z', (extract(epoch from q.created) * 1000)::bigint) order by q.id), '[]'::jsonb) into r
    from (select * from public.moki_msg where lo = least(a, b) and hi = greatest(a, b) and id > coalesce(p_after, 0) order by id desc limit 80) q;
  update public.moki_msg set seen = true where lo = least(a, b) and hi = greatest(a, b) and frm = b and not seen;
  return jsonb_build_object('ok', true, 'msgs', r, 'lock', (select (extract(epoch from until) * 1000)::bigint from public.moki_chat_lock where acc = a and until > now()),
    'warn', exists (select 1 from public.moki_mod_log where acc = b and other = a and kind = 'muster' and created > now() - interval '7 days'));
end $$;

-- ---------- Melden mit Grund; drei verschiedene Melder in 7 Tagen = 1 Tag Chat-Pause ----------
drop function if exists public.moki_soc_report(text, text);
create or replace function public.moki_soc_report(p_token text, p_name text, p_why text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name);
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if b is null or a = b or not public.moki_are_friends(a, b) then return jsonb_build_object('err', 'friend'); end if;
  if (select count(*) from public.moki_report where by_acc = a and created > now() - interval '1 day') >= 5 then return jsonb_build_object('err', 'limit'); end if;
  insert into public.moki_report(by_name, about_name, by_acc, about_acc, msgs, why) select x.name, y.name, a, b, public.moki_mod_snap(a, b, b), left(p_why, 60) from public.moki_acc x, public.moki_acc y where x.id = a and y.id = b;
  if (select count(distinct by_acc) from public.moki_report where about_acc = b and by_acc is not null and created > now() - interval '7 days') >= 3 then
    insert into public.moki_chat_lock(acc, until, why) values (b, now() + interval '1 day', 'meldungen') on conflict (acc) do update set until = greatest(public.moki_chat_lock.until, excluded.until), why = excluded.why;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Admin ----------
create or replace function public.moki_admin_reports(p_admin text) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'von', by_name, 'ueber', about_name, 'warum', why, 'auto', auto, 'msgs', msgs, 'z', created, 'done', done,
    'pause', (select until from public.moki_chat_lock where acc = about_acc and until > now())) order by done, id desc), '[]'::jsonb) from (select * from public.moki_report order by done, id desc limit 100) r);
end $$;
create or replace function public.moki_admin_report_done(p_admin text, p_id bigint, p_unlock boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  update public.moki_report set done = true where id = p_id;
  if p_unlock then
    delete from public.moki_chat_lock where acc = (select about_acc from public.moki_report where id = p_id);
    update public.moki_mod_log set pts = 0 where acc = (select about_acc from public.moki_report where id = p_id);
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Serie: ein Tag zaehlt, sobald man Moki angemeldet oeffnet (Tag nach Berliner Zeit) ----------
create or replace function public.moki_day(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); d date := (now() at time zone 'Europe/Berlin')::date; r public.moki_streak%rowtype; nw boolean := false;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  insert into public.moki_streak(acc, cur, best, last, days) values (a, 1, 1, d, array[d]) on conflict (acc) do nothing returning * into r;
  if found then nw := true;
  else
    update public.moki_streak s set cur = case when s.last = d - 1 then s.cur + 1 else 1 end, best = greatest(s.best, case when s.last = d - 1 then s.cur + 1 else 1 end),
      since = case when s.last = d - 1 then s.since else now() end, last = d, days = (s.days || d)[greatest(1, cardinality(s.days) - 12):] where s.acc = a and s.last < d returning * into r;
    if found then nw := true; else select * into r from public.moki_streak where acc = a; end if;
  end if;
  return jsonb_build_object('ok', true, 'cur', r.cur, 'best', r.best, 'new', nw, 'days', (select jsonb_agg(x - date '1970-01-01') from unnest(r.days) x));
end $$;
create or replace function public.moki_streak_of(p_token text, p_name text) returns jsonb language sql stable security definer set search_path to '' as $$
  select case when public.moki_acc_of(p_token) is null then jsonb_build_object('err', 'session') else
    coalesce((select jsonb_build_object('ok', true, 'cur', case when last >= (now() at time zone 'Europe/Berlin')::date - 1 then cur else 0 end, 'best', best) from public.moki_streak where acc = public.moki_acc_named(p_name)), jsonb_build_object('ok', true, 'cur', 0, 'best', 0)) end $$;
create or replace function public.moki_streak_board(p_token text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare a uuid := null; d date := (now() at time zone 'Europe/Berlin')::date; rows jsonb; me jsonb;
begin
  if p_token is not null then select s.acc into a from public.moki_acc_sess s where s.th = encode(extensions.digest(p_token, 'sha256'), 'hex'); end if;
  with t as (select m.*, s.cur v, s.since, s.acc, row_number() over (order by s.cur desc, s.since, s.acc) rk from public.moki_streak s join public.moki_acc m on m.id = s.acc where s.last >= d - 1 and s.cur > 0)
  select (select coalesce(jsonb_agg(jsonb_build_object('name', x.name, 'v', x.v, 'prem', x.premium, 'dev', x.dev,
      'avatar', case when x.avatar = 'i:dev' and not x.dev then '' else x.avatar end,
      'frame', case when public.moki_prof_ok('frame', x.frame, x.premium, x.dev, x.nik, x.wicht) then x.frame else '' end,
      'title', case when public.moki_prof_ok('title', x.title, x.premium, x.dev) then x.title else '' end,
      'ncol', case when public.moki_prof_ok('ncol', x.ncol, x.premium, x.dev) then x.ncol else '' end) order by x.rk), '[]'::jsonb) from (select * from t order by rk limit 50) x),
    (select jsonb_build_object('name', name, 'v', v, 'rank', rk) from t where acc = a) into rows, me;
  return jsonb_build_object('ok', true, 'rows', rows, 'me', me);
end $$;
alter function public.moki_streak_of(text, text) volatile;   -- moki_acc_of merkt sich die letzte Nutzung
