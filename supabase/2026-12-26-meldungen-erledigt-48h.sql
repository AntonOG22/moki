-- Erledigte Chat-Meldungen verschwinden 48 Stunden nach dem Erledigen von der Seite "Moderation" (moki_mod_data filtert nach done_at). Migration "meldungen_erledigt_48h".
alter table public.moki_report add column if not exists done_at timestamptz;
create or replace function public.moki_report_done_at() returns trigger language plpgsql set search_path to '' as $f$
begin if new.done and not old.done then new.done_at := now(); elsif not new.done then new.done_at := null; end if; return new; end $f$;
drop trigger if exists moki_report_done_at on public.moki_report;
create trigger moki_report_done_at before update on public.moki_report for each row execute function public.moki_report_done_at();
