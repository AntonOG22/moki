-- Münzen-Links: dritte Sorte neben Premium und Basic (tier 'coins', unit 'coin', n = Anzahl Münzen, 1 bis 1.000.000). Einmal einlösbar, auch mit Dev- und Premium-Konten.
do $do$
declare c record; s text; n text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.moki_prem_link'::regclass and contype = 'c' loop execute format('alter table public.moki_prem_link drop constraint %I', c.conname); end loop;
  alter table public.moki_prem_link add constraint moki_prem_link_art check ((tier in ('basic', 'premium') and unit in ('day', 'week', 'month', 'year') and n between 1 and 999) or (tier = 'coins' and unit = 'coin' and n between 1 and 1000000));
  s := pg_get_functiondef('public.moki_admin_link_make(text,text,int,text,int,text,int)'::regprocedure);
  n := replace(s, 'if p_tier not in (''basic'', ''premium'') or p_unit not in (''day'', ''week'', ''month'', ''year'') or p_n not between 1 and 999 or p_count not between 1 and 25 then return jsonb_build_object(''err'', ''bad''); end if;
  if public.moki_dur(p_n, p_unit) > interval ''10 years'' then', 'if p_n is null or p_count is null or p_count not between 1 and 25 then return jsonb_build_object(''err'', ''bad''); end if;
  if p_tier = ''coins'' then p_unit := ''coin''; if p_n not between 1 and 1000000 then return jsonb_build_object(''err'', ''coins''); end if;
  elsif p_tier not in (''basic'', ''premium'') or p_unit not in (''day'', ''week'', ''month'', ''year'') or p_n not between 1 and 999 then return jsonb_build_object(''err'', ''bad''); end if;
  if p_tier <> ''coins'' and public.moki_dur(p_n, p_unit) > interval ''10 years'' then');
  if n = s then raise exception 'make'; end if; execute n;
  s := pg_get_functiondef('public.moki_link_redeem(text,text)'::regprocedure);
  n := replace(s, 'return jsonb_build_object(''ok'', true, ''already'', true, ''tier'', l.tier, ''until'', l.until); end if;', 'return jsonb_build_object(''ok'', true, ''already'', true, ''tier'', l.tier, ''until'', l.until, ''n'', l.n, ''bal'', (select coins from public.moki_acc where id = a)); end if;');
  if n = s then raise exception 'redeem1'; end if; s := n;
  n := replace(s, '  if r.premium and not r.dev and r.prem_until <= now() then', '  if l.tier = ''coins'' then   -- Muenzen: erst den Shop-Start setzen (vorher zaehlt jede Buchung 0), dann gutschreiben
    perform public.moki_coin_calc(a); if (select coins from public.moki_acc where id = a)::bigint + l.n > 2000000000 then return jsonb_build_object(''err'', ''long''); end if;
    if public.moki_coin_book(a, l.n, ''link'', ''l:'' || l.code) <> l.n then return jsonb_build_object(''err'', ''none''); end if;
    update public.moki_prem_link set acc = a, name = r.name, claimed_at = now() where code = l.code;
    return jsonb_build_object(''ok'', true, ''tier'', ''coins'', ''n'', l.n, ''bal'', (select coins from public.moki_acc where id = a));
  end if;
  if r.premium and not r.dev and r.prem_until <= now() then');
  if n = s then raise exception 'redeem2'; end if; execute n;
end $do$;
