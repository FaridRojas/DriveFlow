\set ON_ERROR_STOP on
\getenv runner_password DF_RUNTIME_PASSWORD
select format('create role df_app login password %L', :'runner_password')
where not exists(select from pg_roles where rolname='df_app') \gexec
grant connect on database driveflow to df_app;
grant usage on schema public to df_app;
