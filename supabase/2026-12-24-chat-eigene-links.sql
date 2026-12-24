-- Eigene Moki-Adresse im Chat: http und https erlaubt, nachgemachte Adressen nicht
do $do$ declare s text; n text; begin s := pg_get_functiondef('public.moki_mod_priv(text)'::regprocedure);
  n := replace(s, $a$r := replace(replace(r, 'https://mokiorg.netlify.app', ''), 'mokiorg.netlify.app', '');$a$, $b$r := regexp_replace(r, '(?<![a-z0-9.@-])(https?://)?mokiorg\.netlify\.app(?![.-]?[a-z0-9])', '', 'g');   -- eigene Adresse, aber keine nachgemachte wie boese-mokiorg.netlify.app$b$);
  if n <> s then execute n; end if; end $do$;

-- Fremde Gratis-Seiten (zum Beispiel nachgemachte Moki-Adressen) auch ohne https:// sperren
do $do$ declare s text; n text; begin s := pg_get_functiondef('public.moki_mod_priv(text)'::regprocedure);
  n := replace(s, $a$if r ~ '(h[tx]{2}ps?:|www\.|$a$, $b$if r ~ '(h[tx]{2}ps?:|www\.|\m[a-z0-9-]+\.(netlify\.app|vercel\.app|pages\.dev|workers\.dev|github\.io|web\.app)\M|$b$);
  if n <> s and s not like '%vercel%' then execute n; end if; end $do$;
