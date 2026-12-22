-- Warnung fuer den Empfaenger, wenn jemand nach der Nummer oder dem Wohnort fragt. Der Absender merkt davon nichts.
alter table public.moki_msg add column if not exists ask text;
create or replace function public.moki_mod_ask(t text) returns text language sql immutable set search_path to '' as $$
  select case
    when f ~ '\m(deine?|dei|eure|your|ur) (echte |richtige |private |neue )?(handy|telefon|tele|tel|mobil|whatsapp|phone)? ?(nummer|numma|numer|nr|num|number)\M|\m(handy|telefon|mobil)nummer\M.{0,15}\m(von dir|geben|schicken|sagen)\M|\mnummern? (aus)?tauschen\M|\m(gib|schick|sag)\M.{0,12}\m(mir|mal)?\M.{0,8}\m(ne|eine|die|deine|mal) (handy|telefon)?nummer\M|\m(hast|benutzt|nutzt) du (auch |eigentlich |schon )?(whatsapp|whatsap|wa|whats app|ne nummer|eine nummer|ne handynummer|eine handynummer)\M' then 'nummer'
    when f ~ '\mwo (wohnst|wonst|wohns|wohnt|wohnste|lebst|lebt) ?(du|ihr|d|u)?\M|\mwo (wohnen|leben) deine\M|\mwoher (kommst|kommt) (du|ihr)\M|\m(wohnst|lebst) du (in|bei|nahe|weit|noch|eigentlich|auch|hier)\M|\m(in|aus) welche[rnms]? (stadt|ort|dorf|strasse|gegend|bundesland|bezirk|viertel)\M|\min welchem land .{0,12}\m(du|ihr)\M|\m(auf|in|an) welche[rn]? schule\M|\mwelche schule\M|\mdeine? (adresse|adrese|anschrift|strasse|hausnummer|postleitzahl|plz|wohnort)\M|\mwo ist dein (haus|zuhause)\M|\mwhere (do )?(you|u) live\M|\mwhere are (you|u) from\M|\myour address\M' then 'ort' end
  from (select public.moki_mod_forms(t) f) x $$;
revoke all on function public.moki_mod_ask(text) from public, anon, authenticated;
do $do$
declare s text; n text;
begin
  s := pg_get_functiondef('public.moki_chat_send(text,text,text,text,text)'::regprocedure);
  n := replace(s, 'moki_msg(lo, hi, frm, txt, game, cid) values (l, h, a, t, g, cd)', 'moki_msg(lo, hi, frm, txt, game, cid, ask) values (l, h, a, t, g, cd, case when t is not null then public.moki_mod_ask(t) end)');
  if n = s then raise exception 'moki_chat_send sieht anders aus als erwartet'; end if; execute n;
  s := pg_get_functiondef('public.moki_chat_get(text,text,bigint)'::regprocedure);
  n := replace(s, $x$'c', case when q.frm = a then q.cid end,$x$, $x$'c', case when q.frm = a then q.cid end, 'a', case when q.frm <> a then q.ask end,$x$);
  if n = s then raise exception 'moki_chat_get sieht anders aus als erwartet'; end if; execute n;
end $do$;
