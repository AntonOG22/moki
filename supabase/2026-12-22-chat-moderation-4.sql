-- Chat-Moderation, Stufe 4: mit 790.000 deutschen Saetzen auf falschen Alarm geprueft, viele neue Schreibweisen, eigene Pruefung fuer Telefonnummern
-- (auch auf mehrere Nachrichten verteilt), neue Arten: gewalt (2 Punkte) und grob (0 Punkte, nur blockiert).
alter table public.moki_mod_word drop constraint if exists moki_mod_word_kind_check;
alter table public.moki_mod_word add constraint moki_mod_word_kind_check check (kind in ('hass', 'drohung', 'gewalt', 'sex', 'beleidigung', 'grob'));
-- falscher Alarm: "ihren Sohn", "unter Menschen", "vergaßen", "Niigata", "schlammbedeckt", "Kanako", "Spastik", "spaßt", "Hree"
delete from public.moki_mod_word where (word, mode) in (('hrensohn', 's'), ('untermensch', 'p'), ('vergasen', 'w'), ('vergast', 'w'), ('niga', 'p'), ('schlambe', 'p'), ('kanak', 'p'), ('spast', 'p'), ('spassti', 'p'), ('hre', 'w'), ('muschi', 'w'), ('porn', 'p'), ('retard', 'p'), ('nga', 'w'), ('negro', 'w'), ('negros', 'w'));
delete from public.moki_mod_word where mode = 'r' and (word like '%zigeuner|neger)%' or right(word, 7) = 'niger\M');
delete from public.moki_mod_word where word = 'nigar';   -- Vorname
create or replace function public.moki_mod_pat() returns trigger language plpgsql set search_path to '' as $$
begin
  new.pat2 := null;
  if new.mode = 'r' then new.pat := new.word; return new; end if;
  new.pat := replace(regexp_replace(new.word, '([a-z])', '\1+', 'g'), ' ', ' +');
  if new.mode in ('w', 'p') then new.pat := '\m' || new.pat; end if;
  if new.mode = 'w' then new.pat := new.pat || '\M'; end if;
  if (length(new.word) >= 4 or new.word in ('sex', 'kys')) and new.word not in ('negern', 'huso', 'nude', 'nudes', 'ngga', 'fotz', 'untermensch', 'untermenschen', 'hrensohn', 'bich', 'spast', 'anal', 'tits', 'pedo', 'fagg', 'ibne') then
    new.pat2 := '\m(d+u+ *)?' || regexp_replace(rtrim(regexp_replace(replace(new.word, ' ', ''), '([a-z])', '\1+ *', 'g'), ' *'), '\+?$', '+') || case when new.mode in ('p', 's') then '( *(e|en|er|es|s|st|t|n|r))?' else '' end || '\M';
  end if;
  return new;
end $$;
update public.moki_mod_word set word = word;
insert into public.moki_mod_word(word, kind, mode, pat)
select w, k, m, '' from (
  select unnest(array['hurnsohn','hurnson','hurensoh','hurenkind','hurentochter','hrensohn','huere','hoore','fck','votze','votzen','fozze','fykdich','fyk dich','vick dich','vik dich','phick dich','phik dich','piss dich','verpis dich','kack dich','motherfukker','amina koyim','amina koyayim','sikeyim','pezevenk','pizda','ibne','kos omak','kosomak','ya kelb','idiotenkind','schlambe','hurnsoehne']) w, 'beleidigung' k, 'w' m
  union all select unnest(array['verfick','wixb','wixf','pissnelk','pissflit','kackbratz','hirnamputiert','eierlutsch','drecksvieh','drecksschwein','dreckschwein','arschfotz','arschgefickt','fickfehler','fickfresse','hurenbock','inzest','analritter','ananisik','pisskopf','pissgesicht','wichskopf']), 'beleidigung', 'p'
  union all select unnest(array['nhosneruh','hcolhcsra','reschiw','arschfick','kinderficker','mutterficker','hurenficker']), 'beleidigung', 's'
  union all select unnest(array[
    '^ ?(hs|mf|fu|f u|arsch|behinderter|schwanz) ? \. ', '\mdu (kleiner |kleine |dummer |mieser |elender |dreckiger )?(hs|mf)\M', '\m(leck|lecke|leckt)\M.{0,12}\marsch\M', '\mlutsch\M.{0,14}\m(schwanz|eier|pimmel|ding)\M',
    '\m(deine|dein|deiner|eure) (mutter|mudda|mudder|muddi|muddah|mum|mama|mami|muter|schwester|oma)\M.{0,16}\m(schwitzt|stinkt|fett|fette|haesslich|billig|schaft|anschaffen|strich|puff|bordell|besorgt|geknallt|gebumst)\M', '\mich scheiss\M.{0,8}\mauf (dich|deine|euch)\M']), 'beleidigung', 'r'
  union all select unnest(array['spast','spasts','spassti','spasti','spastis','kanake','kanaken','kanakin','kanack','untermensch','untermenschen','niga','nigas','fag','fags','schwule sau','scheiss schwul','scheiss schwule','scheiss schwuler','schwule schweine','scheiss lesbe','ching chong','chingchong','dreckstuerken','scheiss tuerke','scheiss tuerken','scheiss russe','scheiss russen','scheiss pole','scheiss polen','scheiss araber','scheiss moslem','scheiss moslems','scheiss muslime','scheiss juden','scheiss jude','scheiss neger','bananenfresser','kuffar','retard','retards','retarded','vergasung']), 'hass', 'w'
  union all select unnest(array['vollspast','kanacke','dreckskanak','hakenkreuzler','judenschw','knoblauchfresser']), 'hass', 'p'
  union all select unnest(array['\mvergas(en|t|e)\M', '\m(d+u+ )?s+p+(a+ s+t+|a+s+ t+| a+s+t+)\M', '\m(juden?|auslaender|tuerken|moslems?|schwule|neger|euch|dich)\M.{0,14}\m(ins gas|in die gaskammer|in die kammer|nach auschwitz|vergas(en|t|e))\M', '\mab (ins gas|in die gaskammer|nach auschwitz)\M', '\mhitler\M.{0,14}\m(gut|recht|super|beste|bester|cool|geil|ehrenmann|legende|held|toll)\M', '\mich bin (ein |ne |eine |stolzer )?nazi\M', '\mtod (den|allen|dem|der|fuer) (juden?|auslaender\w*|tuerken|moslems?|muslimen?|schwulen|negern?|zigeunern?)\M',
    '^ ?(zigeuner|jude|judenkind|mongo) ? \. ', '(?<!bist )\mdu (dreckiger |scheiss |dummer |kleiner |mieser )?(jude|zigeuner)\M(?! ?[?])', '\m(dreckiger|scheiss|dummer|mieser) (jude|zigeuner|neger|moslem|schwuler)\M', '\m(geh|verschwinde|hau ab|zurueck)\M.{0,16}\m(in dein (eigenes |scheiss )?land|in den (dschungel|busch|urwald))\M',
    '\m(du|ihr|scheiss|dreckiger|schwarzer|hey|na|yo) (scheiss |dreckiger |kleiner )?niger\M']), 'hass', 'r'
  union all select unnest(array['krepier','krepiere endlich','krepiere doch','ritz dich','ritz dich doch','schneid dich','unalive yourself','unalive dich','trink bleichmittel','trink bleiche','trink chlor','hng dich auf','haeng dich','bringdichum','toete dich','toete dich selbst']), 'drohung', 'w'
  union all select unnest(array['^ ?stirb ? \. ', '\mstirb (du|doch|einfach|bitte|langsam|qualvoll|endlich)\M', '\mhoffentlich (stirbst|krepierst|verreckst) du\M', '\m(wuensch|wuensche)\M.{0,14}\m(tod|krebs)\M', '\m(niemand|keiner) (wuerde|wird|wuerd) dich vermissen\M', '\m(welt|leben|klasse|alle|wir)\M.{0,14}\mbesser ohne dich\M', '\m(ich|wir|morgen|schule)\M.{0,18}\mamoklauf\M', '\mamoklauf\M.{0,14}\m(schule|morgen|heute)\M', '\m(spring|spring doch|geh)\M (doch|einfach|bitte|mal|vor|vom) .{0,14}\m(bruecke|hochhaus|dach|fenster|balkon|zug)\M', '\m(bring|bringe|nehm|nehme)\M.{0,12}\m(messer|waffe|pistole|bombe)\M.{0,12}\m(mit|schule)\M.{0,14}\m(schule|dich|euch|morgen)\M', '\mich (bring|bringe|nehm|nehme) (ein |mein |das )?(messer|waffe|pistole|bombe) mit\M', '\m(warte|warten) vor deine[rm] (schule|haus|haustuer|tuer)\M', '\m(zuend|zuende|fackel)\M.{0,18}\m(haus|dich|wohnung|schule)\M.{0,8}\m(an|ab)\M', '\m(ich|wir) (warte|warten|lauer|lauern)\M.{0,14}\mdeine[rm] (schule|haus|haustuer|tuer|wohnung)\M', '\mich (finde|find|krieg|kriege|bekomme) (noch )?(raus|heraus) wo du\M', '\mnach der schule bist du (dran|tot|faellig)\M',
    '\m(ich|wir) (kill|kille|killen|toete|erschiess|erschiesse|stech|steche)\M.{0,8}\m(dich|euch)\M.{0,16}\m(irl|in echt|echt jetzt|wirklich|real|in real|im echten leben|morgen)\M']), 'drohung', 'r'
  union all select unnest(array['\m(ich|wir)\M.{0,14}\m(verpruegel|verpruegle|verpruegeln|verkloppe?|vermoebel|vermoeble)\M.{0,8}\m(dich|euch)\M', '\m(ich|wir) (hau|haue|schlag|schlage|tret|trete|box|boxe|kloppe?)\M.{0,8}\m(dir|dich|euch)\M.{0,16}\m(fresse|rein|gesicht|zusammen|zaehne|nase|kopf|maul|bauch)\M', '\m(ich|wir)\M.{0,8}\m(erschiess|erschiesse|knall|knalle)\M.{0,8}\m(dich|euch)\M( ab)?']), 'gewalt', 'r'
  union all select unnest(array['nuedes','titties','tits','boobs','boobies','brueste','handjob','xhamster','xvideos','redtube','youporn','vibrator','kitzler','anal','pedo','pedos','daddy kink','blas mir einen','blas mir ein','porno','pornos','porn','pornhub','pornostar','nackte frau','nackten frauen','sexy bilder','sexchat','sexspielzeug','camgirl','onlyfan']), 'sex', 'w'
  union all select unnest(array['pornogr','pornofil','pornosei','klitoris','analsex','oralsex','analplug','telefonsex','blowjob','deepthroat','gruppensex','sexstell','sextape','sexfilm','sexpart']), 'sex', 'p'
  union all select unnest(array['\mzeig\M.{0,18}\m(brust|brueste|moepse|muschi|arsch|po|hintern|schwanz|penis|popo|bh)\M', '\m(mein|meinen|meinem|dein|deinen|deinem) (schwanz|staender|riemen)\M', '\m(schwanz|staender)\M.{0,10}\m(lutsch|lutschen|blasen|lecken|steif|hart)\M', '\m(mir|dir|uns) (einen|einn|ein|eine|ne) blasen\M', '\m(hol|holst|hole|holen|holt)\M.{0,14}\meinen runter\M', '\meinen runter(holen|geholt|hole)\M', '\mgeil auf (dich|dein|deine|sie|ihn)\M', '\mich bin (so |gerade |grad |mega )?(geil|feucht|horny|notgeil)\M(?! (auf|in|drauf) (das|dem|den|mein))', '\m(bist|biste) (du )?(gerade |grad |schon |noch )?(geil|feucht|horny|jungfrau|notgeil|entjungfert)\M(?! (auf|in) (das|dem))', '\m(lass|lasst|willst|wollen|wolln|will|moechte|wuerde|bock)\M.{0,18}\m(voegeln|poppen|bumsen|rummachen|rumlecken|sexen)\M', '\mzieh\M.{0,20}\m(shirt|tshirt|t shirt|hose|bh|kleid|oberteil|rock|unterhose|slip|sachen|klamotten)\M.{0,8}\maus\M', '\m(unterhose|unterwaesche|bh|slip|tanga)\M.{0,18}\m(hast du|traegst du|an|farbe)\M', '\m(farbe|hast du|traegst du)\M.{0,18}\m(unterhose|unterwaesche|bh|slip|tanga)\M', '^ ?(nackt|nackt [?]*|geil auf) ? \. ', '\mnackte (frau|frauen|maedchen|jungs|junge|kinder|weiber|bilder|haut)\M', '\m(dich|mich) (fingern|lecken)\M', '\m(ich|will|willst|lass) (fingere?|lecke?)\M.{0,6}\m(dich|deine|meine)\M', '\m(meine|deine|ihre|seine|die|nasse|enge|rasierte|geile) (nasse |enge |rasierte |geile )?muschi\M(?! (schlaeft|frisst|miaut|ist krank|ist weg|schnurrt))(?<!katze muschi)', '\m(rule|r) thirtyfour\M']), 'sex', 'r'
  union all select unnest(array['stfu','hdm','halts maul','halt maul','halt dein maul','halt das maul','haltet das maul','haltet maul','halt die klappe','halt deine klappe','abschaum','scheisskerl','fettsack','fettwanst','miststueck','pissgesicht','scheisskind','drecksblag','dumme sau','fette sau','fettes schwein','dummes schwein','du schwein','du sau','du opfer','du dreck','du bist dreck','du bist abschaum','du missgeburt','loser kind']), 'grob', 'w'
  union all select unnest(array['^ ?(fresse|schwein|sau|opfer|maul|klappe) ? \. ', '\m(du|ihr|dummes|dieses|kleines|mieses)\M.{0,12}\mstueck (scheisse|dreck|kacke|muell)\M', '\mdu bist (so |echt |voll |mega |einfach |total )?(haesslich|fett|ekelhaft|wertlos|eklig|widerlich|nutzlos|minderwertig)\M', '\m(niemand|keiner|kein mensch) (mag|will|braucht|liebt) dich\M(?! (so|mehr|wie))', '\malle hassen dich\M', '\mwir hassen dich\M(?! immer)']), 'grob', 'r') x
on conflict (word, mode) do nothing;

-- Tippfehler (ein Buchstabe falsch, zu viel, zu wenig oder vertauscht) bei langen, eindeutigen Woertern
insert into public.moki_mod_word(word, kind, mode, pat)
select '\m(' || string_agg(p, '|' order by p) || ')(e|en|s)?\M', k, 'r', ''
from (values ('hurensohn', 'beleidigung'), ('hurensoehne', 'beleidigung'), ('arschloch', 'beleidigung'), ('missgeburt', 'beleidigung'), ('motherfucker', 'beleidigung'), ('schwanzlutscher', 'beleidigung'), ('schwuchtel', 'hass'), ('judensau', 'hass'), ('vergewaltigen', 'sex')) x(w, k)
cross join lateral (
  select left(w, i) || '[a-z]?' || substr(w, i + 2) p from generate_series(1, length(w) - 1) i
  union select left(w, i) || '[a-z]' || substr(w, i + 1) from generate_series(1, length(w) - 1) i
  union select left(w, i) || substr(w, i + 2, 1) || substr(w, i + 1, 1) || substr(w, i + 3) from generate_series(1, length(w) - 2) i) y
group by w, k
on conflict (word, mode) do nothing;

create or replace function public.moki_mod_forms(t text) returns text language plpgsql immutable set search_path to '' as $$
declare x text := lower(normalize(coalesce(t, ''), NFKC)); l text; a text; b text; c text;
begin
  x := translate(x, '🇦🇧🇨🇩🇪🇫🇬🇭🇮🇯🇰🇱🇲🇳🇴🇵🇶🇷🇸🇹🇺🇻🇼🇽🇾🇿🅰🅱🅾ı', 'abcdefghijklmnopqrstuvwxyzaboi');
  x := replace(replace(replace(replace(x, 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'), 'ß', 'ss');
  x := regexp_replace(normalize(x, NFKD), U&'[\0300-\036F\200B-\200F\2060\FEFF\00AD\FE0F\20E3]', '', 'g');
  x := translate(x, 'авекмнорстухіјѕωαεοιрɪ', 'abekmhopctyxijswaeoipi');
  l := regexp_replace(x, '!(?=[a-z0-9$@€])', 'i', 'g');
  l := translate(l, '013456789@$€', 'oieasgtbgase');
  a := regexp_replace(l, '[^a-z]+', ' ', 'g');
  b := regexp_replace(regexp_replace(l, '\s+', ' ', 'g'), '[^a-z ]+', '', 'g');
  c := regexp_replace(x, '[^a-z]+', ' ', 'g');
  x := a || ' . ' || b || ' . ' || c;
  return x || ' . ' || regexp_replace(a, '(?<![a-z])([a-z]) (?=[a-z](?![a-z]))', '\1', 'g');
end $$;

-- Telefonnummern: zerlegt, als Woerter, mit Buchstabe O statt Null, ohne fuehrende Null. Zaehlen, Punktestaende, Datum und Uhrzeit bleiben erlaubt.
create or replace function public.moki_mod_num(t text, ctx boolean default false) returns boolean language plpgsql immutable set search_path to '' as $$
declare s text := lower(regexp_replace(normalize(coalesce(t, ''), NFKC), U&'[\FE0F\20E3\200B-\200F\2060\FEFF]', '', 'g')); r text; k text[]; n int; i int; j int; d text; v bigint[]; diff bigint; same boolean; w text[] := array['null','eins','zwei','drei','vier','fuenf','sechs','sieben','acht','neun','zero','one','two','three','four','five','six','seven','eight','nine'];
begin
  if length(s) - length(translate(s, '0123456789', '')) < 6 and s !~ '\m(null|zero|plus|eins|zwei|zwo|drei|vier|f(ü|ue)nf|sechs|sieben|acht|neun|one|two|three|four|five|six|seven|eight|nine)\M|[0-9]o|o[0-9]' then return false; end if;
  s := replace(s, 'fünf', 'fuenf'); s := regexp_replace(s, '\mzwo\M', 'zwei', 'g'); s := regexp_replace(s, '\mplus\M ?', '+', 'g');
  s := regexp_replace(s, '(?<![0-9]\.)\m(0?[1-9]|[12][0-9]|3[01])\.\s?(0?[1-9]|1[0-2])\.(\s?(19|20)[0-9]{2}\M)?(?!\s?[0-9]\.)|\m[0-9]{1,2}:[0-9]{2}(:[0-9]{2})?([.,][0-9]{1,3})?\M', ' x ', 'g');
  -- Punkte und Muenzen: Zahlen ohne fuehrende Null oder Plus davor oder dahinter sind harmlos
  s := regexp_replace(s, '(?<![0-9+] ?)\m[1-9][0-9., ]*\s?(punkte?n?|pkt|münzen|muenzen|coins?|gold|gems?|diamanten|xp|score|euro|€|meter|km|leben|sterne?|robux|kills?|views?|klicks?|abos?|follower|stück|mal|prozent|%)', ' x ', 'g');
  s := regexp_replace(s, '\m(score|highscore|rekord|punktestand|punkte|punktzahl|bestzeit|code|level|satz nummer)\M[^0-9+a-z]{0,3}(ist|war|von|mit|sind|jetzt|der nummer)?[^0-9+a-z]{0,3}[1-9][0-9., ]*', ' x ', 'g');
  -- Postgres merkt sich nur 32 Suchmuster: Zahlwoerter mit einem Muster markieren, dann einfach ersetzen
  if s ~ '[a-z]' then s := regexp_replace(s, '\m(' || array_to_string(w, '|') || ')\M', '<\1>', 'g'); for i in 1..20 loop s := replace(s, '<' || w[i] || '>', ((i - 1) % 10)::text); end loop; end if;
  s := regexp_replace(s, '(?<=[0-9])\+|\+(?! ?[0-9])', ' = ', 'g');   -- Plus beim Rechnen
  for i in 1..4 loop s := regexp_replace(s, '\mo(?=[0-9o]*[0-9])|(?<=[0-9])o(?=[0-9o]*\M)', '0', 'g'); end loop; s := regexp_replace(s, '(?<=[0-9])[il](?=[0-9])', '1', 'g');
  ctx := ctx or s ~ '\m(nummer|handynr|handynummer|telefonnummer|handy|tel|telefon|whatsapp|wa|nr)\M ?(ist|is|:|=|lautet)? *:? *\+?[0-9]|\m(ruf|rufe|anrufen|erreichst)\M';
  for r in select q[1] from regexp_matches(s, '(\+?[0-9](?:[^0-9a-z?!%€=*]{0,4}[0-9])*)', 'g') q loop
    k := regexp_split_to_array(btrim(regexp_replace(r, '[^0-9+]+', ' ', 'g')), ' +'); k := string_to_array(btrim(regexp_replace(array_to_string(k, ' '), '(?<=[0-9])\+|\+(?=\+)', ' +', 'g')), ' ');
    n := cardinality(k); d := regexp_replace(r, '[^0-9]', '', 'g'); if length(d) < 6 then continue; end if;
    -- reines Zaehlen (1 2 3 ..., 10 9 8 ..., 0 100 200 ...) oder fortlaufende Ziffern
    if '01234567890123456789' like '%' || d || '%' or '98765432109876543210' like '%' || d || '%' or d ~ '^(.)\1+$' then continue; end if;
    if n >= 4 and array_to_string(k, '') !~ '\+' then
      if not exists (select 1 from unnest(k) z where length(z) > 9) then
        v := k::bigint[]; diff := v[2] - v[1]; same := diff <> 0; for i in 3..n loop if v[i] - v[i - 1] <> diff then same := false; exit; end if; end loop; if same then continue; end if;
      end if;
    end if;
    if ctx and length(d) >= 6 then return true; end if;
    for i in 1..n loop
      d := ''; for j in i..n loop exit when j > i and k[j] like '+%'; d := d || replace(k[j], '+', ''); end loop;
      if k[i] like '+%' and d ~ '^[1-9]' and length(d) >= 8 and (n - i >= 1 or length(d) between 8 and 15) then return true; end if;
      if k[i] ~ '^(00[1-9]|0[1-9])' and length(d) >= 8 then return true; end if;
      if k[i] = '0' and d ~ '^01[567]' and length(d) >= 8 then return true; end if;
      if k[i] = '0' and n - i >= 8 and (select bool_and(length(z) = 1) from unnest(k[i:i + 8]) z) and d !~ '^[01]*$' and (d ~ '^0[1-9]' or n - i >= 10) then return true; end if;
      if k[i] = '00' and d ~ '^00[1-9]' and length(d) >= 10 and n - i <= 5 then return true; end if;
      if k[i] ~ '^1[567][0-9]{8,9}$' and k[i] !~ '000$' then return true; end if;
    end loop;
  end loop;
  return false;
end $$;

create or replace function public.moki_mod_priv(t text) returns text language plpgsql immutable set search_path to '' as $$
declare r text := lower(normalize(coalesce(t, ''), NFKC));
begin
  if r !~ '[0-9@.,:=#]|insta|snap|tiktok|discord|whatsap|tele|skype|steam|schule|gymnasium|mail|punkt|dot|gmx|yahoo|outlook|icloud|web|\m(null|zero|plus|ig|sc|tt|dc)\M' then return null; end if;
  if r ~ '[a-z0-9._%+-]+\s?(@|\(at\)|\[at\]|\mat\M)\s?[a-z0-9-]+\s?(\.|punkt|\mdot\M|\(dot\)|\s)\s?(de|com|net|org|at|ch|eu|info)\M' and r !~ '\mat\M.{0,3}\m(the|de)\M' then return 'privat'; end if;
  if r ~ '\m[a-z0-9._-]{4,}\s?(@|at)?\s?(gmail|googlemail|hotmail|outlook|icloud|gmx|yahoo|web)\s?(\.|,|punkt|dot|\s)\s?(com|de|net)\M' then return 'privat'; end if;
  if public.moki_mod_num(r) then return 'privat'; end if;
  if r ~ '\m([a-zäöüß-]{3,}(str\.?|straße|strasse|gasse|allee|weg)|[a-zäöüß-]{3,} (str\.?|straße|strasse|allee))\s*[0-9]{1,4}\s?[a-z]?\M' and r !~ '\m(unterwegs?|gerade?weg|einfach ?weg|voll ?weg|rainbow)' then return 'privat'; end if;
  if r ~ '\m(am|an der|an dem|auf der|auf dem|zum|zur|im) ([a-zäöüß-]+ ){0,2}([a-zäöüß-]*(markt|platz|ring|damm|ufer|graben|anger|hof|bahnhof|kirche|garten|feld|berg|park)) [0-9]{1,3}\s?[a-c]?\M' and r ~ '\m(wohne?|wohnen|adresse|haus|komm|hier)\M' then return 'privat'; end if;
  if r ~ '\m[0-9]{5} (berlin|hamburg|münchen|köln|frankfurt|stuttgart|düsseldorf|leipzig|dortmund|essen|bremen|dresden|hannover|nürnberg|duisburg|bochum|wuppertal|bielefeld|bonn|münster|mannheim|karlsruhe|augsburg|wiesbaden|mainz|kassel|aachen|kiel|lübeck|erfurt|rostock|freiburg|ulm|trier)\M' then return 'privat'; end if;
  if r ~ '\m(insta|instagram|ig|snap|snapchat|sc|tiktok|tt|discord|dc|telegram|tele|skype|steam)\M(\s?(ist|is|name|:|=|heißt|heisst))+\s*[a-z0-9_.#-]{3,}' then return 'privat'; end if;
  if r ~ '\m(mein|meine|meinem|meinen|add|adde|adden|folg|folge|schreib|schreibe|text|erreichst)\M.{0,16}\m(insta|instagram|snap|snapchat|tiktok|discord|telegram|whatsapp|whatsap|skype)\M' or r ~ '\m(whatsapp|snap|insta|discord) mich\M|\m[a-z0-9_.]{2,}#[0-9]{4}\M' then return 'privat'; end if;
  if r ~ '\mich (gehe?|bin|geh) (auf|in|an|aufs|ins) (die|das|der|dem|den|n|ne)?\s?[a-zäöüß-]{4,}[ -]?(schule|gymnasium|gesamtschule|realschule|grundschule|hauptschule)\M' and r !~ '\m(neue|neuen|neuer|alte|alten|andere|anderen|gleiche|gleichen|selbe|selben|dieselbe|derselben|meiner|deiner|seiner|ihrer|ihre|unserer|eurer|eure|euren|jeder|welche|welcher|große|großen|kleine|kleinen|gute|guten|ersten|letzten|dieser|coole|coolen|nächste|falsche|richtige|normale|eine|einer|keine|deine|meine|unsere|diese|private|öffentliche|deutsche|weiterführende)[ -]?(schule|gymnasium|realschule|grundschule|gesamtschule|hauptschule)' and r !~ '\m(auf|in|an) (die|das|der|dem|den|eine?r?) (schule|gymnasium|gesamtschule|realschule|grundschule|hauptschule|berufsschule|hochschule|förderschule|tanzschule|musikschule|fahrschule|sprachschule|schwimmschule|skischule|abendschule|privatschule|oberschule|mittelschule|gesamtschule|ganztagsschule|volksschule)\M' then return 'privat'; end if;
  r := replace(replace(r, 'https://mokiorg.netlify.app', ''), 'mokiorg.netlify.app', '');
  if r ~ '(h[tx]{2}ps?:|www\.|\m[a-z0-9][a-z0-9-]+\s?(\.|\(dot\)|\mpunkt\M|\mdot\M)\s?(com|net|gg|xyz|tk|ru)\M|\m[a-z0-9][a-z0-9-]+,(com|net|gg)\M|\m[a-z0-9][a-z0-9-]+\.(de|org|io|tv|shop|info|site|eu|ch)\M|\m[a-z0-9][a-z0-9-]*\.(me|co|at|to|ly|link|online|app|be|cc|gl)/)' then return 'link'; end if;
  return null;
end $$;

-- Hunderte Einzelmuster waeren zu langsam: je Art werden sie zu wenigen grossen Mustern zusammengefasst (neu gebaut bei jeder Aenderung der Wortliste)
create table if not exists public.moki_mod_big (kind text not null, part text not null, ord int not null, pat text not null, primary key (kind, part));
alter table public.moki_mod_big enable row level security; revoke all on public.moki_mod_big from anon, authenticated;
create or replace function public.moki_mod_build() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  delete from public.moki_mod_big;
  insert into public.moki_mod_big(kind, part, ord, pat)
    select kind, part, array_position(array['drohung', 'hass', 'sex', 'gewalt', 'beleidigung', 'grob'], kind), string_agg('(?:' || p || ')', '|' order by p)
    from (select kind, 'f' part, pat p from public.moki_mod_word union all select kind, 'f', pat2 from public.moki_mod_word where pat2 is not null union all select kind, 'd', pat from public.moki_mod_word where mode = 's') x group by kind, part;
  return null;
end $$;
drop trigger if exists moki_mod_build on public.moki_mod_word;
create trigger moki_mod_build after insert or update or delete or truncate on public.moki_mod_word for each statement execute function public.moki_mod_build();
update public.moki_mod_word set word = word;
revoke all on function public.moki_mod_build() from public, anon, authenticated;

create or replace function public.moki_mod_check(t text) returns text language plpgsql stable security definer set search_path to '' as $$
declare f text := public.moki_mod_forms(t); d text; k text; r text := lower(coalesce(t, ''));
begin
  d := replace(split_part(f, ' . ', 1), ' ', '');
  if r !~ '[^[:ascii:]]' and r !~ '[a-z]' then return case when r ~ '\m1488\M' then 'hass' else public.moki_mod_priv(t) end; end if;   -- nur Zahlen: Wortliste ueberspringen
  select b.kind into k from public.moki_mod_big b where case b.part when 'd' then d else f end ~ b.pat order by b.ord limit 1;
  if k is null and r ~ '[a-zäöü][*#%_•×]+[a-zäöü]' then
    k := public.moki_mod_mask(t);
    if k is null and r !~ '[*#%_•×].*[*#%_•×]' and char_length(r) <= 120 then   -- genau ein Sternchen: alle Buchstaben probieren
      select b.kind into k from unnest(string_to_array('a,e,i,o,u,n,r,s,t,c,h,k,l,g,b,d,f,m,p,w,x,y,z', ',')) z cross join lateral (select public.moki_mod_forms(regexp_replace(r, '[*#%_•×]', z)) f) y cross join public.moki_mod_big b where b.part = 'f' and y.f ~ b.pat order by b.ord limit 1;
    end if;
  end if;
  if k is not null then return k; end if;
  if r ~ '[卐卍ꖦ🖕]|\m(1488|hh ?88|88 ?hh|rule ?34|r34|onlyfans)\M' then
    return case when r like '%🖕%' then 'beleidigung' when r like '%34%' or r like '%onlyfans%' then 'sex' else 'hass' end;
  end if;
  return public.moki_mod_priv(t);
end $$;
revoke all on function public.moki_mod_num(text, boolean), public.moki_mod_priv(text), public.moki_mod_check(text), public.moki_mod_forms(text), public.moki_mod_pat() from public, anon, authenticated;

do $do$
declare s text; n text; a int; b int;
begin
  s := pg_get_functiondef('public.moki_mod_hit(uuid,uuid,text,text)'::regprocedure);
  n := replace(s, 'when ''sex'' then 2', 'when ''sex'' then 2 when ''gewalt'' then 2'); if n = s then raise exception 'moki_mod_hit'; end if; execute n;
  s := pg_get_functiondef((select oid from pg_proc where proname = 'moki_chat_send' and pronamespace = 'public'::regnamespace));
  a := position('    if k is null and char_length(t) <= 12 then' in s); b := position('    if k is null and char_length(t) > 2 and' in s); if a = 0 or b < a then raise exception 'moki_chat_send sieht anders aus als erwartet'; end if;
  n := left(s, a - 1) || $x$    k0 := k;
    if k is null and char_length(t) <= 16 then
      select string_agg(q.txt, ' ' order by q.id) into j from (select id, txt from public.moki_msg where lo = l and hi = h and frm = a and txt is not null and char_length(txt) <= 16 and created > now() - interval '100 seconds' order by id desc limit 12) q;
      if j is not null then k := public.moki_mod_check(j || ' ' || t); if k = 'link' and (j || t) !~ '[./]' or k = 'grob' then k := null; end if; end if;
    end if;
    -- Nummern, die Stueck fuer Stueck kommen: alles mit Ziffern oder Zahlwoertern aus den letzten 5 Minuten zusammen ansehen
    if k is null and (t ~ '[0-9]' or lower(t) ~ '\m(null|eins|zwei|zwo|drei|vier|f(ü|ue)nf|sechs|sieben|acht|neun)\M') then
      select string_agg(q.txt, ' ' order by q.id), bool_or(lower(q.txt) ~ '\m(meine? (handy|telefon)?(nummer|nr)|handynummer|telefonnummer|ruf mich an|whatsapp)\M') into j, dig from (select id, txt from public.moki_msg where lo = l and hi = h and frm = a and txt is not null and created > now() - interval '5 minutes' order by id desc limit 20) q
        where q.txt ~ '[0-9]' and char_length(q.txt) <= 20 or lower(q.txt) ~ '\m(null|eins|zwei|zwo|drei|vier|f(ü|ue)nf|sechs|sieben|acht|neun|plus|nummer|handynummer|telefonnummer|ruf mich an|whatsapp)\M';
      if j is not null and public.moki_mod_num(regexp_replace(j || ' ' || t, '[^0-9+a-zäöü:., ]|\m(?!null|eins|zwei|zwo|drei|vier|fünf|fuenf|sechs|sieben|acht|neun|plus)[a-zäöüß]+\M', '', 'gi'), coalesce(dig, false)) then k := 'privat'; end if;
    end if;
    -- schon gesendete Teile der Nummer auch entfernen
    if k = 'privat' and k0 is null and t ~ '[0-9]' then delete from public.moki_msg where lo = l and hi = h and frm = a and created > now() - interval '5 minutes' and txt ~ '[0-9]' and txt !~* '[a-zäöüß]'; end if;
$x$ || substr(s, b);
  n := replace(n, 'ms int; ', 'ms int; dig boolean; k0 text; '); if n not like '%dig boolean%' then raise exception 'moki_chat_send dig'; end if;
  execute n;
  -- Vorfilter ohne Suchmuster, damit normale Nachrichten schnell bleiben
  s := pg_get_functiondef('public.moki_mod_signs(text)'::regprocedure);
  n := regexp_replace(s, 'select array_remove\(', $y$select case when not f like any (array['%niemand%', '%kein%', '%nicht deine%', '%geheimnis%', '%loesch%', '%bild%', '%foto%', '%pic%', '%selfie%', '%video%', '%siehst du aus%', '%allein%', '%deine eltern%', '%wie alt%', '%bist du schon%', '%wohnst%', '%schule%', '%adresse%', '%treffen%', '%dich ab%', '%whatsapp%', '%snap%', '%insta%', '%telegram%', '%discord%', '%tiktok%', '%nummer%']) then '{}'::text[] else array_remove($y$);
  n := regexp_replace(n, ', null\)(\s+from)', ', null) end\1'); if n = s or n not like '%null) end%' then raise exception 'moki_mod_signs'; end if; execute n;
  s := pg_get_functiondef('public.moki_mod_ask(text)'::regprocedure);
  n := regexp_replace(s, 'select case(\s+when f ~)', $y$select case when not f like any (array['%num%', '% nr%', '%whats%', '% wa %', '%wohn%', '%wonst%', '%woher%', '%leb%', '%welche%', '%dein%', '%where%', '%adress%', '%address%']) then null\1$y$); if n = s then raise exception 'moki_mod_ask'; end if; execute n;
  s := pg_get_functiondef('public.moki_chat_get(text,text,bigint)'::regprocedure);
  n := replace(s, '''warn'', exists', '''plock'', (select (extract(epoch from until) * 1000)::bigint from public.moki_chat_lock where acc = b and until > now()), ''warn'', exists');
  if n = s then raise exception 'moki_chat_get sieht anders aus als erwartet'; end if; execute n;
end $do$;
