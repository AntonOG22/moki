-- GIFs im Chat (nur Premium). Gespeichert wird nur Kennung und Link; die Edge Function moki-gif prueft Altersstufe g. Schluessel: Edge-Function-Secret GIPHY_KEY.
create table if not exists public.moki_gif_ok (id text primary key, ok boolean not null, url text, w int, h int, at timestamptz not null default now());
alter table public.moki_gif_ok enable row level security; revoke all on public.moki_gif_ok from anon, authenticated;
alter table public.moki_msg add column if not exists gif text;
alter table public.moki_msg drop constraint if exists moki_msg_check1;
alter table public.moki_msg add constraint moki_msg_check1 check (num_nonnulls(txt, game, gif) = 1);
create or replace function public.moki_gif_who(p_token text, p_id text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); g public.moki_gif_ok%rowtype;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  if not coalesce((select premium from public.moki_acc where id = a), false) then return jsonb_build_object('err', 'prem'); end if;
  select * into g from public.moki_gif_ok where id = p_id and at > now() - interval '30 days';
  return jsonb_build_object('ok', true, 'known', g.ok);
end $$;
create or replace function public.moki_gif_put(p_id text, p_ok boolean, p_url text, p_w int, p_h int) returns void language sql security definer set search_path to '' as $$
  insert into public.moki_gif_ok(id, ok, url, w, h) values (p_id, p_ok, p_url, p_w, p_h) on conflict (id) do update set ok = excluded.ok, url = excluded.url, w = excluded.w, h = excluded.h, at = now() $$;
revoke all on function public.moki_gif_who(text, text), public.moki_gif_put(text, boolean, text, int, int) from public, anon, authenticated;
grant execute on function public.moki_gif_who(text, text), public.moki_gif_put(text, boolean, text, int, int) to service_role;
do $do$
declare s text; n text;
begin
  s := pg_get_functiondef('public.moki_chat_send(text,text,text,text,text)'::regprocedure);
  n := replace(s, 'p_cid text DEFAULT NULL::text)', 'p_cid text DEFAULT NULL::text, p_gif text DEFAULT NULL::text)');
  n := replace(n, 'cd text := case when', 'gf text := case when p_gif ~ ''^[A-Za-z0-9]{4,40}$'' then p_gif end; cd text := case when');
  n := replace(n, '  if g is not null then t := null; end if;', '  if gf is not null then
    t := null; g := null;
    if not coalesce((select premium from public.moki_acc where id = a), false) then return jsonb_build_object(''err'', ''prem''); end if;
    if not exists (select 1 from public.moki_gif_ok where id = gf and ok) then return jsonb_build_object(''err'', ''gif''); end if;
  end if;
  if g is not null then t := null; end if;');
  n := replace(n, 'if (t is null and g is null) or', 'if (t is null and g is null and gf is null) or');
  n := replace(n, 'select created, lo, hi, txt, game, row_number()', 'select created, lo, hi, txt, game, gif, row_number()');
  n := replace(n, 'lower(coalesce(q.txt, ''#'' || q.game)) = lower(coalesce(t, ''#'' || g))', 'lower(coalesce(q.txt, ''#'' || q.game, ''%'' || q.gif)) = lower(coalesce(t, ''#'' || g, ''%'' || gf))');
  n := replace(n, 'txt, game, cid, ask) values (l, h, a, t, g, cd,', 'txt, game, gif, cid, ask) values (l, h, a, t, g, gf, cd,');
  if n not like '%p_gif text DEFAULT%' or n not like '%gf text :=%' or n not like '%''err'', ''gif''%' or n not like '%and gf is null) or%' or n not like '%game, gif, row_number%' or n not like '%|| gf))%' or n not like '%g, gf, cd,%' then raise exception 'moki_chat_send sieht anders aus als erwartet'; end if;
  drop function public.moki_chat_send(text, text, text, text, text);
  execute n;
  s := pg_get_functiondef('public.moki_chat_get(text,text,bigint)'::regprocedure);
  n := replace(s, '''t'', q.txt,', '''t'', coalesce(q.txt, case when q.gif is not null then ''GIF'' end), ''f'', case when q.gif is not null then (select jsonb_build_object(''i'', k.id, ''u'', k.url, ''w'', k.w, ''h'', k.h) from public.moki_gif_ok k where k.id = q.gif) end,');
  if n = s then raise exception 'moki_chat_get sieht anders aus als erwartet'; end if; execute n;
  s := pg_get_functiondef('public.moki_soc_state(text,text)'::regprocedure);
  n := replace(s, '''t'', l.txt,', '''t'', coalesce(l.txt, case when l.gif is not null then ''GIF'' end),');
  if n = s then raise exception 'moki_soc_state sieht anders aus als erwartet'; end if; execute n;
  s := pg_get_functiondef('public.moki_mod_snap(uuid,uuid,uuid)'::regprocedure);
  n := replace(s, '''t'', q.txt,', '''t'', coalesce(q.txt, ''GIF: https://giphy.com/gifs/'' || q.gif),');
  if n = s then raise exception 'moki_mod_snap sieht anders aus als erwartet'; end if; execute n;
end $do$;
notify pgrst, 'reload schema';
