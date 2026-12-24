-- Wer hat den Spiel-Link geschickt? Nur Name, Bild und Zeichen (dasselbe, was die Bestenliste ohne Anmeldung zeigt).
create or replace function public.moki_invite_who(p_name text) returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce((select jsonb_build_object('ok', true, 'name', m.name, 'prem', m.premium, 'basic', coalesce(m.basic_until > now(), false), 'dev', m.dev, 'claude', m.claude, 'wear', m.wear,
    'avatar', case when m.avatar = 'i:dev' and not m.dev then '' else m.avatar end,
    'frame', case when public.moki_prof_ok('frame', m.frame, (m.premium or coalesce(m.basic_until > now(), false)), m.dev, m.nik, m.wicht) then m.frame else '' end,
    'ncol', case when public.moki_prof_ok('ncol', m.ncol, (m.premium or coalesce(m.basic_until > now(), false)), m.dev) then m.ncol else '' end)
    from public.moki_acc m where length(p_name) <= 40 and m.name_l = lower(btrim(p_name))), jsonb_build_object('err', 'none')) $$;
revoke all on function public.moki_invite_who(text) from public; grant execute on function public.moki_invite_who(text) to anon, authenticated;
