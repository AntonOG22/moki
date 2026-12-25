-- Spiele mit Dateien aus einem privaten Repo: moki_launcher.quelle = 'besitzer/repo@zweig', Key im Tresor ('spiel:<id>'). Edge Function spiel-datei holt die Dateien.
alter table public.moki_launcher add column if not exists quelle text;
create or replace function public.moki_spiel_quelle(p_token text, p_id text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a uuid := public.moki_acc_of(p_token); l public.moki_launcher%rowtype; o boolean; p boolean;
begin
  if a is null or public.moki_acc_banned(a) then return jsonb_build_object('err', 'konto'); end if;
  select * into l from public.moki_launcher where id = lower(btrim(coalesce(p_id, ''))) and quelle is not null; if not found then return jsonb_build_object('err', 'none'); end if;
  select a = any(c.owner_ids) into o from public.moki_acc_cfg c where c.id = 1; select m.premium into p from public.moki_acc m where m.id = a;
  if not coalesce(case when l.nur_fuer is not null then l.nur_fuer = a else p or o end, false) then return jsonb_build_object('err', 'none'); end if;
  return jsonb_build_object('ok', true, 'repo', split_part(l.quelle, '@', 1), 'zweig', coalesce(nullif(split_part(l.quelle, '@', 2), ''), 'main'), 'key', (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'spiel:' || l.id));
end $f$;
revoke all on function public.moki_spiel_quelle(text, text) from public, anon, authenticated;
grant execute on function public.moki_spiel_quelle(text, text) to service_role;
create or replace function public.moki_spiel_key(p_token text, p_id text, p_key text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare a uuid := public.moki_acc_of(p_token); i text := lower(btrim(coalesce(p_id, ''))); s uuid;
begin
  if a is null or public.moki_acc_banned(a) or not exists (select 1 from public.moki_launcher l, public.moki_acc_cfg c where l.id = i and c.id = 1 and a = any(c.owner_ids)) then return jsonb_build_object('err', 'none'); end if;
  if coalesce(p_key, '') !~ '^[A-Za-z0-9_]{20,255}$' then return jsonb_build_object('err', 'key'); end if;
  select id into s from vault.secrets where name = 'spiel:' || i;
  if s is null then perform vault.create_secret(p_key, 'spiel:' || i); else perform vault.update_secret(s, p_key); end if;
  return jsonb_build_object('ok', true);
end $f$;
