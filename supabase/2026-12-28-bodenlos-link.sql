-- Chat-Filter: genau die Adresse vom eigenen Spiel Bodenlos erlauben (mit oder ohne ?raum=ABCD). Der Raumcode bleibt im Text und wird weiter geprueft.
create or replace function public.moki_link_strip(t text) returns text language plpgsql stable security definer set search_path to '' as $function$
declare c text;
begin
  if t is null then return t; end if;
  if t ilike '%bodenlos-spielserver.%' then
    t := regexp_replace(t, '(^|\s)(https://)?bodenlos-spielserver\.moki-spiele\.workers\.dev(/?\?raum=([a-z0-9]{4})|/)?(?=[.,!?)]*(\s|$))', '\1 \4 ', 'gi');
  end if;
  if t not like '%/#/p/%' then return t; end if;
  for c in select distinct m[1] from regexp_matches(t, 'mokiorg\.netlify\.app/#/p/([A-Za-z0-9]{16})\M', 'g') m loop
    if exists (select 1 from public.moki_prem_link where code = c) then t := replace(replace(t, 'https://mokiorg.netlify.app/#/p/' || c, ' '), 'mokiorg.netlify.app/#/p/' || c, ' '); end if;
  end loop;
  return t;
end $function$;
