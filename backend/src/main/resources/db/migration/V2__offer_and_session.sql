create table used_refresh(digest bytea primary key,session_id uuid not null references auth_session);
create view practice_slot as
select w.instructor_id, u.display_name as teacher,v.id vehicle_id,v.model,v.transmission,t starts_at,t+interval '1 hour' ends_at
from work_window w join instructor i on i.user_id=w.instructor_id and i.can_practice
join app_user u on u.id=i.user_id and u.enabled cross join vehicle v
cross join lateral generate_series(date_trunc('hour',w.starts_at), w.ends_at-interval '1 hour',interval '1 hour') t
where v.enabled and t>=w.starts_at and not exists(select from calendar_event e where e.status<>'CANCELLED'
and (e.instructor_id=w.instructor_id or e.vehicle_id=v.id)
and tstzrange(e.starts_at,e.ends_at,'[)') && tstzrange(t,t+interval '1 hour','[)'));
create view booking_detail as
select b.id,b.event_id as "eventId",b.enrollment_id as "enrollmentId",b.student_id as "studentId",
b.starts_at as "startsAt",b.ends_at as "endsAt",b.status,b.version,e.kind,e.instructor_id as "instructorId",
e.version as "eventVersion",u.display_name as teacher,v.model,v.transmission,c.name as course
from booking b join calendar_event e on e.id=b.event_id join app_user u on u.id=e.instructor_id
left join vehicle v on v.id=e.vehicle_id join course c on c.id=b.course_id;
