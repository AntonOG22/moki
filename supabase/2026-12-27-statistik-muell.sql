-- Unity-Spiele legen Nutzungsstatistik (Analytics/ArchivedEvents) als tausende kleine Dateien ab. Das sind keine Spielstaende:
-- nicht mehr annehmen, Vorhandenes loeschen, Grenze fuer die Anzahl der Eintraege auf 10000.
do $mig$
declare d text; n text; alt text := $x$  if jsonb_array_length(p_items) = 0 then return jsonb_build_object('ok', true); end if;$x$;
  neu text := $x$  p_items := (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(p_items) e
    where coalesce(e->>'i', '') !~ '^ix:/idbfs\|FILE_DATA\|"/idbfs/[0-9a-f]{32}/Unity/[^/"]+/Analytics/ArchivedEvents/');
  if jsonb_array_length(p_items) = 0 then return jsonb_build_object('ok', true, 'seq', 0, 'bytes', (select bytes from public.moki_acc where id = a)); end if;$x$;
  vorher bigint; weg bigint; nachher bigint;
begin
  d := pg_get_functiondef('public.moki_sync_push(text,jsonb)'::regprocedure);
  if (length(d) - length(replace(d, alt, ''))) <> length(alt) then raise exception 'Stelle nicht genau einmal gefunden'; end if;
  n := replace(d, alt, neu); execute n;
  select count(*) into vorher from public.moki_acc_data;
  delete from public.moki_acc_data where id ~ '^ix:/idbfs\|FILE_DATA\|"/idbfs/[0-9a-f]{32}/Unity/[^/"]+/Analytics/ArchivedEvents/';
  get diagnostics weg = row_count;
  select count(*) into nachher from public.moki_acc_data;
  if vorher - weg <> nachher or weg > 14000 or nachher < 7000 then raise exception 'Unerwartet: % geloescht, % uebrig', weg, nachher; end if;
  update public.moki_acc a set bytes = (select coalesce(sum(length(v) + length(id)), 0) from public.moki_acc_data where acc = a.id);
  update public.moki_acc_cfg set max_rows = 10000 where id = 1;
end $mig$;
