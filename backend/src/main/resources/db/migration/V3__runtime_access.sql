-- The installer creates the login before migration. Disposable standalone database tests may omit it.
do $grant$
begin
  if exists(select from pg_roles where rolname='df_app') then
    grant select,insert,update,delete on app_user,student,instructor,auth_session,used_refresh,course,enrollment,vehicle,work_window,calendar_event,booking,evaluation,skill_score,review,notification,request_log to df_app;
    grant select,insert on audit_event to df_app;
    grant usage,select on all sequences in schema public to df_app;
    grant select on v_enrollment_hours,practice_slot,booking_detail to df_app;
  end if;
end
$grant$;
