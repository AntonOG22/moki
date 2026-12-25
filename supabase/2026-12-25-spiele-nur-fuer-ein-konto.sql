-- Spiele, die nur ein einziges Konto bekommt: moki_launcher.nur_fuer = Konto, meta = Name, Bild und Beschreibung fuer die Kachel.
-- Fuer alle anderen (auch Premium und Admins) tut der Server so, als gaebe es das Spiel nicht.
alter table public.moki_launcher add column if not exists nur_fuer uuid references public.moki_acc(id) on delete cascade, add column if not exists meta jsonb;

create or replace function public.moki_launch(p_token text, p_id text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare l public.moki_launcher%rowtype; a uuid; ok boolean := false;
begin
  select * into l from public.moki_launcher where id = lower(btrim(coalesce(p_id, '')));
  if not found then return jsonb_build_object('err', 'none'); end if;
  if l.nur_fuer is not null then
    a := public.moki_acc_of(p_token);
    if a is null or a <> l.nur_fuer or public.moki_acc_banned(a) then return jsonb_build_object('err', 'none'); end if;
    return jsonb_build_object('ok', true, 'html', l.html);
  end if;
  if l.free_from is not null and l.free_from <= (now() at time zone 'Europe/Berlin')::date then return jsonb_build_object('ok', true, 'html', l.html); end if;
  a := public.moki_acc_of(p_token);
  if a is null then return jsonb_build_object('err', case when p_token is null then 'prem' else 'session' end); end if;
  if public.moki_acc_banned(a) then return jsonb_build_object('err', 'ban'); end if;
  -- nur mit Premium oder als Besitzer; Admin allein reicht nicht
  select m.premium or a = any(coalesce((select owner_ids from public.moki_acc_cfg where id = 1), '{}')) into ok from public.moki_acc m where m.id = a;
  if not coalesce(ok, false) then return jsonb_build_object('err', 'prem'); end if;
  return jsonb_build_object('ok', true, 'html', l.html);
end $f$;

create or replace function public.moki_meine(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a uuid := public.moki_acc_of(p_token);
begin
  if a is null then return jsonb_build_object('err', 'session'); end if;
  return jsonb_build_object('ok', true, 'spiele', coalesce((select jsonb_agg(l.meta || jsonb_build_object('id', l.id) order by l.id) from public.moki_launcher l where l.nur_fuer = a), '[]'::jsonb));
end $f$;
revoke all on function public.moki_meine(text) from public;
grant execute on function public.moki_meine(text) to anon, authenticated, service_role;
