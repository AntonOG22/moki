-- Moki Wrapped 2026. Die Tabelle moki_wrapped haelt einen festen Schnappschuss vom 26. Dezember 2026 (wird nicht mehr weitergezaehlt):
--   acc, d (alle Zahlen als jsonb), ps (Rohdaten der Tagesstatistik), seen (wann das Konto es zum ersten Mal ganz gesehen hat).
-- Die Tabelle ist schon angelegt und gefuellt, von aussen gesperrt (RLS ohne Regeln, keine Rechte). Hier stehen nur die drei Funktionen.
-- In d stehen andere Konten nur als id. Namen werden erst beim Lesen geholt: geloeschte und blockierte Konten fallen so von selbst weg.
create or replace function public.moki_wrapped_name(a uuid, b uuid) returns text language sql stable security definer set search_path to '' as $$
  select m.name from public.moki_acc m where m.id = b and not exists (select 1 from public.moki_mute x where x.blocked and ((x.acc = a and x.other = b) or (x.acc = b and x.other = a)));
$$;
revoke all on function public.moki_wrapped_name(uuid, uuid) from public, anon, authenticated;

create or replace function public.moki_wrapped_get(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); w public.moki_wrapped%rowtype;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  select * into w from public.moki_wrapped where acc = a;
  if not found then return jsonb_build_object('ok', true); end if;
  return jsonb_build_object('ok', true, 'seen', w.seen is not null, 'd', w.d || jsonb_build_object(
    'seele', (select coalesce(jsonb_agg(jsonb_build_array(q.n, q.p, q.g, q.s) order by q.o), '[]'::jsonb) from (select z.*, public.moki_wrapped_name(a, (x ->> 0)::uuid) n, x -> 1 p, x -> 2 g, x -> 3 s from jsonb_array_elements(w.d -> 'seele') with ordinality z(x, o)) q where q.n is not null),
    'gegen', (select coalesce(jsonb_agg(jsonb_build_array(q.n, q.p) order by q.o), '[]'::jsonb) from (select z.o, public.moki_wrapped_name(a, (x ->> 0)::uuid) n, x -> 1 p from jsonb_array_elements(w.d -> 'gegen') with ordinality z(x, o)) q where q.n is not null),
    'chat', (select coalesce(jsonb_agg(jsonb_build_array(q.n, q.c) order by q.o), '[]'::jsonb) from (select z.*, public.moki_wrapped_name(a, (x ->> 0)::uuid) n, x -> 1 c from jsonb_array_elements(w.d -> 'chat') with ordinality z(x, o)) q where q.n is not null)));
end $$;

create or replace function public.moki_wrapped_seen(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token);
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  update public.moki_wrapped set seen = now() where acc = a and seen is null;
  return jsonb_build_object('ok', true);
end $$;

-- Karte im Chat: nur die eigene oder die von einem Freund, der sie mir in diesem Chat auch wirklich geschickt hat
create or replace function public.moki_wrapped_card(p_token text, p_name text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid := public.moki_acc_of(p_token); b uuid := public.moki_acc_named(p_name); w public.moki_wrapped%rowtype;
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  if b is null then return jsonb_build_object('err', 'none'); end if;
  if a <> b and (not public.moki_are_friends(a, b) or not exists (select 1 from public.moki_msg where lo = least(a, b) and hi = greatest(a, b) and frm = b and game = 'wrapped-2026')) then return jsonb_build_object('err', 'friend'); end if;
  select * into w from public.moki_wrapped where acc = b;
  if not found then return jsonb_build_object('err', 'none'); end if;
  return jsonb_build_object('ok', true, 'name', (select name from public.moki_acc where id = b), 'd', jsonb_build_object('sek', w.d -> 'sek',
    'sp', (select coalesce(jsonb_agg(jsonb_build_array(x -> 0, x -> 1) order by o), '[]'::jsonb) from jsonb_array_elements(w.d -> 'sp') with ordinality z(x, o)),
    'spn', jsonb_array_length(w.d -> 'sp') + jsonb_array_length(w.d -> 'kurz'), 'abzn', jsonb_array_length(w.d -> 'abz'),
    'seele', (select coalesce(jsonb_agg(jsonb_build_array(q.n, q.p)), '[]'::jsonb) from (select z.o, public.moki_wrapped_name(b, (x ->> 0)::uuid) n, x -> 1 p from jsonb_array_elements(w.d -> 'seele') with ordinality z(x, o) where public.moki_wrapped_name(b, (x ->> 0)::uuid) is not null order by z.o limit 1) q)));
end $$;
revoke all on function public.moki_wrapped_get(text), public.moki_wrapped_seen(text), public.moki_wrapped_card(text, text) from public;
grant execute on function public.moki_wrapped_get(text), public.moki_wrapped_seen(text), public.moki_wrapped_card(text, text) to anon, authenticated;
