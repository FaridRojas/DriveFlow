\set ON_ERROR_STOP on
begin;
do $$ begin if current_database() not like 'df_load_%' then raise exception 'Se requiere base aislada de carga'; end if; end $$;
create temporary table load_people as select user_id,row_number() over(order by user_id)-1 n from student order by user_id limit 20;
create temporary table load_teachers as select user_id,row_number() over(order by user_id)-1 n from instructor limit 3;
create temporary table load_cars as select id,row_number() over(order by id)-1 n from vehicle where enabled limit 3;
insert into course(code,name,practice_hours,theory_hours,fee_cop) values('CARGA','Histórico sintético',20,0,0);
create temporary table load_en as select gen_random_uuid() id,p.user_id student_id,g n from generate_series(0,499) g join load_people p on p.n=g%20;
insert into enrollment(id,student_id,course_id,status,fee_cop) select e.id,e.student_id,c.id,'COMPLETED',0 from load_en e cross join course c where c.code='CARGA';
create temporary table load_classes as select gen_random_uuid() id,g, t.user_id instructor_id,v.id vehicle_id,e.id enrollment_id,e.student_id,
timestamptz '2018-01-01 08:00-05'+make_interval(days=>g/24,hours=>(g/3)%8) start_time
from generate_series(0,9999) g join load_teachers t on t.n=g%3 join load_cars v on v.n=g%3 join load_en e on e.n=g/20;
insert into calendar_event(id,kind,course_id,instructor_id,vehicle_id,starts_at,ends_at,status,created_by)
select l.id,'PRACTICE',c.id,instructor_id,vehicle_id,start_time,start_time+interval '1h','FINISHED',instructor_id
from load_classes l cross join course c where c.code='CARGA';
-- Assign students round-robin within each cohort so adjacent simultaneous events belong to separate learners.
update load_classes l set enrollment_id=e.id,student_id=e.student_id from load_en e where e.n=(l.g/400)*20+l.g%20;
insert into booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,status,created_by)
select l.id,enrollment_id,l.student_id,e.course_id,e.starts_at,e.ends_at,1,1,'ATTENDED',e.instructor_id from load_classes l join calendar_event e on e.id=l.id;
commit;
