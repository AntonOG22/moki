-- Chat-Moderation, Stufe 2: zerlegte Woerter ("wix er", "hu re"), Sternchen ("w*xer"), andere Schreibweisen ("wikser"), Woerter ueber mehrere Nachrichten.
alter table public.moki_mod_word add column if not exists pat2 text;
create or replace function public.moki_mod_pat() returns trigger language plpgsql set search_path to '' as $$
begin
  new.pat2 := null;
  if new.mode = 'r' then new.pat := new.word; return new; end if;
  new.pat := replace(regexp_replace(new.word, '([a-z])', '\1+', 'g'), ' ', ' +');
  if new.mode in ('w', 'p') then new.pat := '\m' || new.pat; end if;
  if new.mode = 'w' then new.pat := new.pat || '\M'; end if;
  -- dasselbe Wort mit Luecken an beliebiger Stelle, muss aber an einer Wortgrenze anfangen und aufhoeren ("wenig gern" bleibt erlaubt)
  if (length(new.word) >= 4 or new.word in ('sex', 'kys')) and new.word not in ('negern', 'huso', 'nude', 'nudes', 'ngga', 'fotz') then
    new.pat2 := '\m(d+u+ *)?' || rtrim(replace(regexp_replace(replace(new.word, ' ', ''), '([a-z])', '\1+ *', 'g'), '  ', ' '), ' *') || case when new.word ~ '.' then '' end;
    new.pat2 := regexp_replace(new.pat2, '\+?$', '+') || case when new.mode in ('p', 's') then '( *(e|en|er|es|s|st|t|n|r))?' else '' end || '\M';
  end if;
  return new;
end $$;
update public.moki_mod_word set word = word;

insert into public.moki_mod_word(word, kind, mode, pat)
select w, k, m, '' from (
  select unnest(array['wixa','wixxa','wichsa','wxer','wixr','wichsr','hurre','huhre','hurn','hoe','bich','bitsch','biatch','fik dich','fikk dich','figg dich','fickdich','fikdich','fuk you','fuk u','fck you','fck u','fick','spacko','spako','behindi','nutensohn','nuttensohn','huansohn','aloch','asloch','leck meine eier','lutsch meine eier','du arsch','du arschi','scheiss kind','halt dein maul du']) w, 'beleidigung' k, 'w' m
  union all select unnest(array['wikser','wickser','wigser','vixer','vichser','wixxer','wixen','huhrens','hurenson','hurnson','horensohn','huerensohn','arschloh','arshloch','arschlock','arschlog','arschlecker','arschkriecher','mistgeburt','missgebuhrt','misgeburd','schlambe','schlaempe','hackfresse','dreckskind','pimmel','motherfuka','muttaficker','mutterficker']), 'beleidigung', 'p'
  union all select unnest(array['porno']), 'sex', 'p'
  union all select unnest(array['mongoloid','spassti','schwuchtl','schwuhchtel','nigah','niger du','niga','nigar','kanack']), 'hass', 'p'
  union all select unnest(array['\mdu (dreckiger |scheiss |dummer )?(jude|zigeuner|neger)\M']), 'hass', 'r'
  union all select unnest(array['\m(d+u+ *)?[wv]+ *i+ *(x+|c+ *h+ *s+|c* *k+ *s+|g+ *s+|c+ *s+)( *x+| *s+)* *(e+ *r+|a+|a+ *h+|e+ *r+ *(s|n|in))\M']), 'beleidigung', 'r') x
on conflict (word, mode) do nothing;
delete from public.moki_mod_word where word in ('hoe', 'hurn', 'niger du');

-- Woerter mit Sternchen: aus "w*xer" wird ein Suchmuster, das gegen die Wortliste laeuft
create or replace function public.moki_mod_mask(t text) returns text language plpgsql stable security definer set search_path to '' as $$
declare k text; m text; x text := lower(normalize(coalesce(t, ''), NFKC));
begin
  x := replace(replace(replace(replace(x, 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'), 'ß', 'ss');
  for m in select q[1] from regexp_matches(x, '([a-z]+(?:[*#%_•×][*#%_•×]*[a-z]*)+)', 'g') q loop
    if length(regexp_replace(m, '[^a-z]', '', 'g')) < 3 and m !~ '^[a-z][*#%_•×]{2,}[a-z]$' then continue; end if;
    select w.kind into k from public.moki_mod_word w where w.mode <> 'r' and w.word ~ ('^' || regexp_replace(regexp_replace(m, '[*#%_•×]', '[a-z]{0,2}', 'g'), '\[a-z\]\{0,2\}', '[a-z]{1,2}') || '$') limit 1;
    if k is not null then return k; end if;
  end loop;
  return null;
end $$;

create or replace function public.moki_mod_check(t text) returns text language plpgsql stable security definer set search_path to '' as $$
declare f text := public.moki_mod_forms(t); d text; k text; r text := lower(coalesce(t, ''));
begin
  d := replace(split_part(f, ' . ', 1), ' ', '');
  select w.kind into k from public.moki_mod_word w where f ~ w.pat or f ~ w.pat2 or (w.mode = 's' and d ~ w.pat)
    order by array_position(array['drohung', 'hass', 'sex', 'beleidigung'], w.kind) limit 1;
  if k is null and r ~ '[a-z][*#%_•×]' then k := public.moki_mod_mask(t); end if;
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
revoke all on function public.moki_mod_mask(text), public.moki_mod_check(text), public.moki_mod_pat() from public, anon, authenticated;

-- Senden: kurze Nachrichten hintereinander werden zusammen geprueft ("du wix" + "er")
do $do$
declare s text := pg_get_functiondef('public.moki_chat_send(text,text,text,text)'::regprocedure); n text;
begin
  n := replace(s, 'char_length(t) <= 5 then', 'char_length(t) <= 12 then');
  n := replace(n, 'char_length(txt) <= 5 and created', 'char_length(txt) <= 12 and created');
  n := replace(n, $x$string_agg(q.txt, '' order by q.id)$x$, $x$string_agg(q.txt, ' ' order by q.id)$x$);
  n := replace(n, 'public.moki_mod_check(j || t); if', $x$public.moki_mod_check(j || ' ' || t); if$x$);
  if n = s or n not like '%<= 12 then%' then raise exception 'moki_chat_send sieht anders aus als erwartet'; end if;
  execute n;
end $do$;
