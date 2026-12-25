-- Eigene Admin-Liste nur fuer das Spiel Flucht! (moki_acc_cfg.flucht_ids). moki_acc_who und moki_acc_login melden dafuer 'flucht': true.
alter table public.moki_acc_cfg add column if not exists flucht_ids uuid[] not null default '{}';
do $$ declare d text; n text; begin
  d := pg_get_functiondef('public.moki_acc_who(text)'::regprocedure); n := replace(d, '''owner'', a = any(c.owner_ids),', '''owner'', a = any(c.owner_ids), ''flucht'', a = any(c.flucht_ids),'); if n = d then raise exception 'who nicht gefunden'; end if; execute n;
  d := pg_get_functiondef('public.moki_acc_login(text,text)'::regprocedure); n := replace(d, '''owner'', r.id = any(c.owner_ids),', '''owner'', r.id = any(c.owner_ids), ''flucht'', r.id = any(c.flucht_ids),'); if n = d then raise exception 'login nicht gefunden'; end if; execute n;
end $$;
