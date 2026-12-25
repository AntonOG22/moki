-- Schalter "Spiele" im Admin-Panel: wer darf ein Spiel aus moki_launcher spielen? nur_fuer gesetzt = nur dieses Konto, free_from erreicht = alle, sonst Premium.
-- moki_meine liefert jedem Besucher die Spiele, die er sehen darf (art: ich, premium, alle), mit Name und Bild, falls sie nicht in der Seite stehen.
update public.moki_launcher l set meta = jsonb_build_object('title', t.n) from (values ('jetpack-joyride','Jetpack Joyride'),('bacon-survivor','Bacon Survivor'),('slime-journey','Slime Journey'),('astrosurvivor','AstroSurvivor'),('digger-escape','Digger Escape')) t(i, n) where l.id = t.i and l.meta is null;

create or replace function public.moki_spiel_art(l public.moki_launcher) returns text language sql stable set search_path to '' as $f$
  select case when l.nur_fuer is not null then 'ich' when l.free_from is not null and l.free_from <= (now() at time zone 'Europe/Berlin')::date then 'alle' else 'premium' end $f$;
revoke all on function public.moki_spiel_art(public.moki_launcher) from public, anon, authenticated;

create or replace function public.moki_meine(p_token text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a uuid := public.moki_acc_of(p_token);
begin
  return jsonb_build_object('ok', true, 'spiele', coalesce((select jsonb_agg(coalesce(l.meta, '{}'::jsonb) || jsonb_build_object('id', l.id, 'art', public.moki_spiel_art(l)) || case when l.free_from is not null then jsonb_build_object('seit', l.free_from) else '{}'::jsonb end order by l.id)
    from public.moki_launcher l where l.nur_fuer is null or l.nur_fuer = a), '[]'::jsonb));
end $f$;

create or replace function public.moki_admin_spiele(p_admin text) returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'titel', coalesce(l.meta->>'title', l.id), 'bild', l.meta->>'image', 'art', public.moki_spiel_art(l), 'ab', l.free_from) order by lower(coalesce(l.meta->>'title', l.id))) from public.moki_launcher l), '[]'::jsonb);
end $f$;

create or replace function public.moki_admin_spiel_set(p_admin text, p_id text, p_art text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare n int; o uuid;
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  if p_art not in ('ich', 'premium', 'alle') then return jsonb_build_object('err', 'bad'); end if;
  select owner_ids[1] into o from public.moki_acc_cfg where id = 1;
  update public.moki_launcher set nur_fuer = case when p_art = 'ich' then o end, free_from = case when p_art = 'alle' then (now() at time zone 'Europe/Berlin')::date end where id = p_id;
  get diagnostics n = row_count; return jsonb_build_object('ok', n > 0);
end $f$;
revoke all on function public.moki_admin_spiele(text), public.moki_admin_spiel_set(text, text, text) from public;
grant execute on function public.moki_admin_spiele(text), public.moki_admin_spiel_set(text, text, text) to anon, authenticated, service_role;
