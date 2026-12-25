-- Zugangs-Key fuer ein Spiel, das nur einem Konto gehoert: liegt verschluesselt im Tresor (vault, Name 'spiel:<id>').
-- moki_launch setzt ihn beim Start fuer __KEY__ ein, moki_spiel_key speichert einen neuen (nur das Konto, dem das Spiel gehoert).
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.moki_launch(text,text)'::regprocedure);
  n := replace(d, 'or public.moki_acc_banned(a) then return jsonb_build_object(''err'', ''none''); end if;
    return jsonb_build_object(''ok'', true, ''html'', l.html);', 'or public.moki_acc_banned(a) then return jsonb_build_object(''err'', ''none''); end if;
    return jsonb_build_object(''ok'', true, ''html'', replace(l.html, ''__KEY__'', coalesce((select v.decrypted_secret from vault.decrypted_secrets v where v.name = ''spiel:'' || l.id), '''')));');
  if n = d then raise exception 'moki_launch nicht gefunden'; end if; execute n;
end $$;

create or replace function public.moki_spiel_key(p_token text, p_id text, p_key text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a uuid := public.moki_acc_of(p_token); i text := lower(btrim(coalesce(p_id, ''))); s uuid;
begin
  if a is null or public.moki_acc_banned(a) or not exists (select 1 from public.moki_launcher where id = i and nur_fuer = a) then return jsonb_build_object('err', 'none'); end if;
  if coalesce(p_key, '') !~ '^[A-Za-z0-9_]{20,255}$' then return jsonb_build_object('err', 'key'); end if;
  select id into s from vault.secrets where name = 'spiel:' || i;
  if s is null then perform vault.create_secret(p_key, 'spiel:' || i); else perform vault.update_secret(s, p_key); end if;
  return jsonb_build_object('ok', true);
end $f$;
revoke all on function public.moki_spiel_key(text, text, text) from public;
grant execute on function public.moki_spiel_key(text, text, text) to anon, authenticated, service_role;
