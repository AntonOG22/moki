-- Spam-Schutz: hoechstens alle 5 Sekunden eine Nachricht; zweimal hintereinander dasselbe, dann fuer das dritte Mal 3 Sekunden mehr.
do $do$
declare s text := pg_get_functiondef('public.moki_chat_send(text,text,text,text,text)'::regprocedure); n text;
begin
  n := replace(s, $x$  l := least(a, b); h := greatest(a, b);$x$, $x$  l := least(a, b); h := greatest(a, b);
  select ceil(extract(epoch from (max(q.created) + case when count(*) filter (where q.rn <= 2 and q.lo = l and q.hi = h and lower(coalesce(q.txt, '#' || q.game)) = lower(coalesce(t, '#' || g))) = 2 then interval '8 seconds' else interval '5 seconds' end - now())) * 1000)::int into ms
    from (select created, lo, hi, txt, game, row_number() over (order by id desc) rn from public.moki_msg where frm = a order by id desc limit 2) q;
  if ms > 150 then return jsonb_build_object('err', 'wait', 'ms', ms); end if;$x$);
  n := replace(n, 'sg text[]; cd text', 'sg text[]; ms int; cd text');
  n := replace(n, $x$interval '2 minutes') >= 3 then k := 'spam'$x$, $x$interval '2 minutes') >= 8 then k := 'spam'$x$);
  if n not like '%ms int; cd text%' or n not like '%''wait''%' or n not like '%>= 8 then k := ''spam''%' then raise exception 'moki_chat_send sieht anders aus als erwartet'; end if;
  execute n;
end $do$;
