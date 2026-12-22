-- Testchat fuer Entwickler: die Nachricht laeuft durch die echte Funktion moki_chat_send, mit zwei Wegwerf-Konten und dem Verlauf,
-- den der Browser mitschickt. Danach wird alles zurueckgerollt (raise + exception), es bleibt nichts in der Datenbank.
create or replace function public.moki_lab_send(p_token text, p_by text, p_txt text, p_state jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare me uuid := public.moki_acc_of(p_token); a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); ta text := encode(extensions.gen_random_bytes(24), 'hex'); tb text := encode(extensions.gen_random_bytes(24), 'hex');
  na text := 'zl' || substr(ta, 1, 14); nb text := 'zl' || substr(tb, 1, 14); r jsonb; g jsonb; n0 bigint; res jsonb;
begin
  if me is null then return jsonb_build_object('err', 'session'); end if;
  if not coalesce((select dev from public.moki_acc where id = me), false) then return jsonb_build_object('err', 'dev'); end if;
  if length(p_state::text) > 60000 or p_by not in ('me', 't') then return jsonb_build_object('err', 'len'); end if;
  begin
    insert into public.moki_acc(id, name, pw) values (a, na, 'x'), (b, nb, 'x');
    insert into public.moki_acc_sess(th, acc) values (encode(extensions.digest(ta, 'sha256'), 'hex'), a), (encode(extensions.digest(tb, 'sha256'), 'hex'), b);
    insert into public.moki_friend(lo, hi, asker, ok) values (least(a, b), greatest(a, b), a, true);
    insert into public.moki_msg(lo, hi, frm, txt, game, cid, created)
      select least(a, b), greatest(a, b), case when m->>'by' = p_by then a else b end, left(m->>'t', 300), case when m->>'t' is null then coalesce(m->>'g', 'x') end, 'labtest-' || (m->>'i'), now() - make_interval(secs => greatest(0, (m->>'s')::float8))
      from jsonb_array_elements(coalesce(p_state->'msgs', '[]')) with ordinality q(m, o) order by o limit 100;
    insert into public.moki_mod_log(acc, other, kind, pts, created)
      select case when m->>'by' = p_by then a else b end, case when m->>'by' = p_by then b else a end, m->>'kind', (m->>'pts')::int, now() - make_interval(secs => greatest(0, (m->>'s')::float8))
      from jsonb_array_elements(coalesce(p_state->'log', '[]')) with ordinality q(m, o) order by o limit 100;
    select coalesce(max(id), 0) into n0 from public.moki_mod_log where acc = a;
    r := public.moki_chat_send(p_token => ta, p_name => nb, p_txt => p_txt);
    g := public.moki_chat_get(tb, na, 0);
    res := jsonb_build_object('ok', true, 'r', r - 'i', 'pause', g->'plock', 'warn', g->'warn',
      'ask', (select ask from public.moki_msg where id = (r->>'i')::bigint),
      'log', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'pts', coalesce(pts, 0)) order by id), '[]') from public.moki_mod_log where acc = a and id > n0),
      'keep', (select coalesce(jsonb_agg(substr(cid, 9)::int), '[]') from public.moki_msg where frm = a and cid like 'labtest-%'),
      'report', exists (select 1 from public.moki_report where about_acc = a));
    raise exception using errcode = 'ZL001', message = 'zurueckrollen';
  exception when sqlstate 'ZL001' then null;
  end;
  return res;
end $$;
revoke all on function public.moki_lab_send(text, text, text, jsonb) from public;
grant execute on function public.moki_lab_send(text, text, text, jsonb) to anon, authenticated;
