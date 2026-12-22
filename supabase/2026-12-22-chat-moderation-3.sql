-- Chat-Moderation, Stufe 3: N-Wort in allen gaengigen Schreibweisen, weitere Hassbegriffe; Chat-Pausen im Admin-Panel ansehen und beenden.
insert into public.moki_mod_word(word, kind, mode, pat)
select w, 'hass', m, '' from (
  select unnest(array['nig','nigg','nigs','nga','ngr','negro','negros','negga','neggar','negger','nega','neeger','naeger','nieger','niegger','nixxer','nixxa','knigger','reggin','aggin','nword','n word','n wort','nwort','chink','paki','pakis','tranny','krueppel','downie','tschusch','tschuschen','zigeunerpack','judenpack','white power','auslaender raus','jude verrecke','juden vergasen','ab ins gas','gaskammer fuer','vergasung']) w, 'w' m
  union all select unnest(array['niggar','niggah','nigguh','nigga','niggo','schlitzauge','kameltreiber','kampflesbe','homofuerst','dreckstuerke','scheisstuerke','drecksauslaender','scheissneger','drecksneger','hausneger','bimbo','negerl','negerk']), 'p'
  union all select unnest(array['ziegenficker','niggernigger','scheissneger','heilhitla','siegheyl']), 's'
  union all select unnest(array[
    '\m(d+u+ *)?n+ *i+ *(g+ *g+ *(e+ *r+|a+|u+|o+|e+|r+|a+ *r+|i+)|q+ *q+ *(e+ *r+|a+|u+)|k+ *k+ *(e+ *r+|a+)|b+ *b+ *(e+ *r+|a+))( *(h|s|n|z|in|chen|lein))*\M',
    '\m(du|ihr|ein|der|so|bist|scheiss|dreckiger|schwarzer|kleiner|hey|na|yo|mein) (scheiss |dreckiger |kleiner )?niger\M']), 'r') x
on conflict (word, mode) do nothing;

-- auch 6 und 9 als g lesen ("ni99a")
do $do$
declare s text := pg_get_functiondef('public.moki_mod_forms(text)'::regprocedure); n text;
begin
  n := replace(s, $x$'0134578@$€', 'oieastbase'$x$, $x$'013456789@$€', 'oieasgtbgase'$x$);
  if n = s then raise exception 'moki_mod_forms sieht anders aus als erwartet'; end if;
  execute n;
end $do$;

-- Wer hat gerade Chat-Pause? Mit den letzten blockierten Nachrichten.
create or replace function public.moki_admin_locks(p_admin text) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('name', a.name, 'bis', l.until, 'warum', l.why,
      'msgs', (select coalesce(jsonb_agg(jsonb_build_object('t', q.txt, 'art', q.kind, 'z', q.created) order by q.id), '[]'::jsonb)
        from (select * from public.moki_mod_log g where g.acc = l.acc and g.pts > 0 and g.created > now() - interval '48 hours' order by g.id desc limit 12) q)) order by l.until), '[]'::jsonb)
    from public.moki_chat_lock l join public.moki_acc a on a.id = l.acc where l.until > now());
end $$;
-- Pause beenden: die Punkte der letzten Zeit verfallen, sonst waere man beim naechsten Verstoss sofort wieder lange gesperrt
create or replace function public.moki_admin_unlock(p_admin text, p_name text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare a uuid; n int;
begin
  if not public.gate_is_admin(p_admin) then raise exception 'forbidden'; end if;
  a := public.moki_acc_named(p_name); delete from public.moki_chat_lock where acc = a; get diagnostics n = row_count;
  update public.moki_mod_log set pts = 0 where acc = a and pts > 0;
  return jsonb_build_object('ok', n > 0);
end $$;
