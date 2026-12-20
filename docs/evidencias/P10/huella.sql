-- Ejecutar con psql -XAtq -v ON_ERROR_STOP=1 en la base de la demo.
-- No exportar filas, sesiones ni credenciales.
begin read only;
set local role df_app;
with state as (
select 'app_user' as rel,to_jsonb(u)-'password_hash' as val from app_user u
union all select 'instructor',to_jsonb(x) from instructor x
union all select 'student',to_jsonb(x) from student x
union all select 'vehicle',to_jsonb(x) from vehicle x
union all select 'course',to_jsonb(x) from course x
union all select 'enrollment',to_jsonb(x) from enrollment x
union all select 'work_window',to_jsonb(x) from work_window x
union all select 'booking',to_jsonb(x) from booking x
union all select 'calendar_event',to_jsonb(x) from calendar_event x
union all select 'evaluation',to_jsonb(x) from evaluation x
union all select 'skill_score',to_jsonb(x) from skill_score x
union all select 'review',to_jsonb(x) from review x
union all select 'notification',to_jsonb(x) from notification x
union all select 'audit_event',to_jsonb(x) from audit_event x
) select count(*),encode(sha256(convert_to(string_agg(rel||val::text,chr(10) order by rel,val::text),'UTF8')),'hex') from state;
commit;
