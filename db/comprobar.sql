-- Ejecutar en una base desechable después de V1, con psql -v ON_ERROR_STOP=1.
-- Las filas son ficticias y la transacción de prueba se revierte.
BEGIN;
DO $test$
DECLARE
 a uuid:=gen_random_uuid(); t uuid:=gen_random_uuid(); i uuid:=gen_random_uuid();
 s uuid:=gen_random_uuid(); s2 uuid:=gen_random_uuid(); s3 uuid:=gen_random_uuid();
 m uuid:=gen_random_uuid(); n uuid:=gen_random_uuid(); o uuid:=gen_random_uuid();
 c uuid:=gen_random_uuid(); v uuid:=gen_random_uuid();
 p uuid:=gen_random_uuid(); q uuid:=gen_random_uuid(); r uuid:=gen_random_uuid();
 b uuid:=gen_random_uuid(); h timestamptz:='2030-03-05 08:00-05';
 d interval:=interval '1 hour'; con text;
BEGIN
 INSERT INTO app_user(id,email,display_name,password_hash,role)
 SELECT uid,uid::text||'@example.invalid','Demo','!disabled!',rol
 FROM (VALUES (a,'ADMIN'),(t,'INSTRUCTOR'),(i,'INSTRUCTOR'),(s,'STUDENT'),(s2,'STUDENT'),(s3,'STUDENT')) AS f(uid,rol);
 INSERT INTO student(user_id) VALUES (s),(s2),(s3);
 INSERT INTO instructor(user_id) VALUES (t),(i);
 INSERT INTO course(id,code,name,practice_hours,theory_hours,fee_cop) VALUES (c,'DEMO','Prueba',2,1,1000);
 INSERT INTO enrollment(id,student_id,course_id,fee_cop) VALUES (m,s,c,1000),(n,s2,c,1000),(o,s3,c,1000);
 INSERT INTO vehicle(id,plate,model,transmission) VALUES (v,'PRB001','Modelo','MANUAL');
 INSERT INTO work_window(instructor_id,starts_at,ends_at) VALUES (t,h,h+4*d);
 INSERT INTO calendar_event(id,kind,course_id,instructor_id,vehicle_id,starts_at,ends_at,capacity,created_by)
 VALUES (p,'PRACTICE',c,t,v,h,h+d,1,a),(q,'THEORY',c,i,NULL,h,h+d,2,a),
        (r,'THEORY',c,t,NULL,h+d,h+2*d,2,a);
 RAISE NOTICE 'BD01 OK | Eventos contiguos para un instructor';
 BEGIN
   INSERT INTO calendar_event(kind,instructor_id,starts_at,ends_at,created_by)
   VALUES ('INSTRUCTOR_BLOCK',t,h+d/2,h+2*d,a);
   RAISE EXCEPTION 'BD02 faltó exclusión';
 EXCEPTION WHEN exclusion_violation THEN
   GET STACKED DIAGNOSTICS con=CONSTRAINT_NAME;
   IF con<>'teacher_busy' THEN RAISE; END IF;
 END;
 RAISE NOTICE 'BD02 OK | Cruce de instructor';
 BEGIN
   INSERT INTO calendar_event(kind,vehicle_id,starts_at,ends_at,created_by) VALUES ('VEHICLE_BLOCK',v,h,h+d,a);
   RAISE EXCEPTION 'BD03 faltó exclusión';
 EXCEPTION WHEN exclusion_violation THEN
   GET STACKED DIAGNOSTICS con=CONSTRAINT_NAME;
   IF con<>'car_busy' THEN RAISE; END IF;
 END;
 RAISE NOTICE 'BD03 OK | Conflicto de vehículo';
 INSERT INTO booking(id,event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
 VALUES (b,p,m,s,c,h,h+d,1,1,a);
 BEGIN
   INSERT INTO booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
   VALUES(q,m,s,c,h,h+d,2,1,a);
   RAISE EXCEPTION 'BD04 faltó exclusión';
 EXCEPTION WHEN exclusion_violation THEN
   GET STACKED DIAGNOSTICS con=CONSTRAINT_NAME;
   IF con<>'student_busy' THEN RAISE; END IF;
 END;
 RAISE NOTICE 'BD04 OK | El alumno no se solapa entre modalidades';
 INSERT INTO booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
 VALUES(q,n,s2,c,h,h+d,2,1,a),(q,o,s3,c,h,h+d,2,2,a);
 BEGIN
   INSERT INTO booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
   VALUES(r,m,s,c,h+d,h+2*d,2,3,a);
   RAISE EXCEPTION 'BD05 cupo inexistente';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
 RAISE NOTICE 'BD05 OK | Se permiten dos plazas y se rechaza una tercera';
 BEGIN
   INSERT INTO booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
   VALUES(r,n,s,c,h+d,h+2*d,2,1,a);
   RAISE EXCEPTION 'BD06 matrícula ajena';
 EXCEPTION WHEN foreign_key_violation THEN NULL;
 END;
 RAISE NOTICE 'BD06 OK | Matrícula de otro alumno';
 BEGIN
   UPDATE booking SET status='CANCELLED',cancel_reason='Traslado' WHERE id=b;
   UPDATE calendar_event SET status='CANCELLED' WHERE id=p;
   INSERT INTO booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
   VALUES(q,m,s,c,h,h+d,2,2,a);
   RAISE EXCEPTION 'BD07 plaza ocupada';
 EXCEPTION WHEN unique_violation THEN
   GET STACKED DIAGNOSTICS con=CONSTRAINT_NAME;
   IF con<>'booking_seat_uq' THEN RAISE; END IF;
 END;
 IF NOT EXISTS (SELECT 1 FROM booking WHERE id=b AND status='BOOKED') OR
    NOT EXISTS (SELECT 1 FROM calendar_event WHERE id=p AND status='PLANNED') THEN RAISE EXCEPTION 'BD07 perdió original'; END IF;
 RAISE NOTICE 'BD07 OK | Se revierte el cambio si el destino tiene la plaza ocupada';
 IF NOT EXISTS (SELECT 1 FROM v_enrollment_hours WHERE enrollment_id=m AND kind='PRACTICE' AND available=1 AND reserved=1 AND completed=0)
 THEN RAISE EXCEPTION 'BD08 saldo'; END IF;
 UPDATE booking SET status='ATTENDED' WHERE id=b;
 UPDATE calendar_event SET status='FINISHED' WHERE id=p;
 IF NOT EXISTS (SELECT 1 FROM v_enrollment_hours WHERE enrollment_id=m AND kind='PRACTICE' AND available=1 AND reserved=0 AND completed=1)
 THEN RAISE EXCEPTION 'BD08 doble consumo'; END IF;
 RAISE NOTICE 'BD08 OK | La asistencia no descuenta dos veces';
 UPDATE booking SET status='CANCELLED',cancel_reason='Prueba' WHERE event_id=q AND student_id=s2;
 INSERT INTO booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
 VALUES(r,n,s2,c,h+d,h+2*d,2,1,a);
 UPDATE booking SET status='ABSENT' WHERE event_id=r AND student_id=s2;
 IF NOT EXISTS (SELECT 1 FROM v_enrollment_hours WHERE enrollment_id=n AND kind='THEORY' AND available=1 AND completed=0)
 THEN RAISE EXCEPTION 'BD09 horas'; END IF;
 RAISE NOTICE 'BD09 OK | Cancelación y ausencia liberan el saldo';
 BEGIN
   INSERT INTO booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
   VALUES(r,m,s,c,h+2*d,h+3*d,2,2,a);
   RAISE EXCEPTION 'BD10 intervalo falso';
 EXCEPTION WHEN foreign_key_violation THEN NULL;
 END;
 RAISE NOTICE 'BD10 OK | Horas enlazadas al evento correcto';
END
$test$;
ROLLBACK;
