-- Offizielles Konto "Claude" zum Testen: steht mit 0 in den Bestenlisten, seine Spielzeit und Streak werden nie gezaehlt, eigenes Zeichen und Abzeichen.
-- Das Passwort ist zufaellig und nirgends gespeichert; zum Testen wird ueber die Datenbank eine kurze Sitzung angelegt und danach geloescht.
-- Geaendert (per pg_get_functiondef + replace, Migration moki_claude_konto): moki_board, moki_streak_board, moki_profile_get, moki_acc_who, moki_profile_set, moki_stats_push, moki_day, moki_badge_vals, moki_acc_cleanup
alter table public.moki_acc add column if not exists claude boolean not null default false;
insert into public.moki_badge_def(id, m, goal) values ('claude', 'claude', 1) on conflict (id) do nothing;
-- moki_soc_state liefert fuer Freunde auch 'claude' (Migration moki_soc_state_claude)
