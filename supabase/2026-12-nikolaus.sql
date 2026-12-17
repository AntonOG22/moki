-- Nikolaus 2026 (bereits auf dem Supabase-Projekt lgztiptcaqjxufbmvpcv angewendet; hier nur zur Dokumentation).
-- Stiefel 6. bis 9. Dezember (Berlin), Verlosung von Moki Premium am 10. Dezember 0 Uhr. Anton, Dev-Konten und Premium-Konten sind ausgeschlossen.
alter table public.moki_acc add column if not exists nik boolean not null default false;
alter table public.moki_acc add column if not exists nik_at timestamptz;
create table if not exists public.moki_nik_win (id int primary key default 1 check (id = 1), acc uuid references public.moki_acc(id) on delete set null, name text, pool int not null default 0, drawn_at timestamptz not null default now());
alter table public.moki_nik_win enable row level security;
-- Funktionen: moki_prof_ok(5 Argumente, Rahmen "nikolaus" nur mit nik), moki_nik_draw(), moki_nik_status(p_token), moki_nik_claim(p_token);
-- angepasst: moki_acc_who, moki_board, moki_profile_get, moki_profile_set (geben 'nik' bzw. pruefen den Rahmen mit r.nik).
-- Den vollstaendigen Funktionstext aus dem Supabase-Projekt exportieren: select pg_get_functiondef(oid) from pg_proc where proname like 'moki_nik%' or proname like 'moki_prof_ok';
