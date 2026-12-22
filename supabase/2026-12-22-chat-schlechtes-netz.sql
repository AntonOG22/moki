-- Chat bei schlechtem Netz: jede Nachricht hat eine eigene Kennung (cid). Schickt das Geraet sie nochmal, weil die Antwort verloren ging,
-- kommt sie trotzdem nur einmal an, und ein blockierter Text zaehlt nur einmal als Verstoss.
alter table public.moki_msg add column if not exists cid text;
create unique index if not exists moki_msg_cid on public.moki_msg(frm, cid) where cid is not null;
alter table public.moki_mod_log add column if not exists cid text;
do $do$
declare s text := pg_get_functiondef('public.moki_chat_send(text,text,text,text)'::regprocedure); n text;
begin
  n := replace(s, 'p_game text DEFAULT NULL::text)', 'p_game text DEFAULT NULL::text, p_cid text DEFAULT NULL::text)');
  n := replace(n, 'j text; sg text[];', $x$j text; sg text[]; cd text := case when p_cid ~ '^[a-z0-9-]{8,40}$' then p_cid end;$x$);
  n := replace(n, $x$  select until into u from public.moki_chat_lock where acc = a and until > now();$x$, $x$  if cd is not null then
    select id into n from public.moki_msg where frm = a and cid = cd;
    if found then return jsonb_build_object('ok', true, 'i', n, 'again', true); end if;
    select kind into k from public.moki_mod_log where acc = a and cid = cd limit 1;
    if found then return jsonb_build_object('err', 'mod', 'kind', k, 'until', (select (extract(epoch from until) * 1000)::bigint from public.moki_chat_lock where acc = a and until > now())); end if;
  end if;
  select until into u from public.moki_chat_lock where acc = a and until > now();$x$);
  n := replace(n, 'u := public.moki_mod_hit(a, b, k, t);', $x$u := public.moki_mod_hit(a, b, k, t);
      update public.moki_mod_log set cid = cd where id = (select max(id) from public.moki_mod_log where acc = a) and cd is not null;$x$);
  n := replace(n, 'moki_msg(lo, hi, frm, txt, game) values (l, h, a, t, g)', 'moki_msg(lo, hi, frm, txt, game, cid) values (l, h, a, t, g, cd)');
  if n not like '%p_cid text DEFAULT%' or n not like '%if cd is not null%' or n not like '%set cid = cd%' or n not like '%t, g, cd)%' or n not like '%cd text :=%' then raise exception 'moki_chat_send sieht anders aus als erwartet'; end if;
  drop function public.moki_chat_send(text, text, text, text);
  execute n;
  s := pg_get_functiondef('public.moki_chat_get(text,text,bigint)'::regprocedure);
  n := replace(s, $x$'g', q.game,$x$, $x$'g', q.game, 'c', case when q.frm = a then q.cid end,$x$);
  if n = s then raise exception 'moki_chat_get sieht anders aus als erwartet'; end if;
  execute n;
end $do$;
