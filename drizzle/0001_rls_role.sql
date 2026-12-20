-- The role row-level security applies to (RLS_ROLE in src/server/db/client.ts). Rerun rlsRoleSql() in a new
-- migration when tables with ownRows() are added.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'app_rls') then create role "app_rls" nologin; end if;
end $$;
--> statement-breakpoint
do $$ begin
  -- since Postgres 16, creating a role makes its creator a member who may not switch to it (set_option is false), so
  -- being a member isn't enough: grant it unless switching is already allowed
  if not exists (select 1 from pg_auth_members m join pg_roles r on r.oid = m.roleid
                 where r.rolname = 'app_rls' and m.set_option
                   and m.member = (select oid from pg_roles where rolname = current_user)) then
    execute 'grant "app_rls" to ' || quote_ident(current_user);
  end if;
end $$;
--> statement-breakpoint
grant select, insert, update, delete on "notes" to "app_rls";
--> statement-breakpoint
grant usage, select on all sequences in schema public to "app_rls";
