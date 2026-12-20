-- Keep the two correlated exclusions independent so each can use its GiST index.
create or replace view practice_slot as
select w.instructor_id,u.display_name as teacher,v.id vehicle_id,v.model,v.transmission,
       t starts_at,t+interval '1 hour' ends_at
from work_window w
join instructor i on i.user_id=w.instructor_id and i.can_practice
join app_user u on u.id=i.user_id and u.enabled
cross join vehicle v
cross join lateral generate_series(date_trunc('hour',w.starts_at),w.ends_at-interval '1 hour',interval '1 hour') t
where v.enabled and t>=w.starts_at
  and not exists(select from calendar_event e where e.status<>'CANCELLED' and e.instructor_id is not null
    and e.instructor_id=w.instructor_id and tstzrange(e.starts_at,e.ends_at,'[)') && tstzrange(t,t+interval '1 hour','[)'))
  and not exists(select from calendar_event e where e.status<>'CANCELLED' and e.vehicle_id is not null
    and e.vehicle_id=v.id and tstzrange(e.starts_at,e.ends_at,'[)') && tstzrange(t,t+interval '1 hour','[)'));
