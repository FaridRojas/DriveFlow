-- DriveFlow | PostgreSQL 17.10 | Flyway. Usar una base nueva, con schema public.
-- Requiere permiso de creación de la extensión en la base de pruebas.
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE app_user (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(254) NOT NULL CHECK (email = lower(btrim(email)) AND email <> ''),
  display_name varchar(100) NOT NULL CHECK (btrim(display_name) <> ''),
  password_hash text NOT NULL,
  role varchar(12) NOT NULL CHECK (role IN ('STUDENT','INSTRUCTOR','ADMIN')),
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  version bigint NOT NULL DEFAULT 0,
  UNIQUE(email), UNIQUE(id,role)
);
CREATE TABLE student (
  user_id uuid PRIMARY KEY,
  user_role varchar(12) NOT NULL DEFAULT 'STUDENT' CHECK (user_role = 'STUDENT'),
  FOREIGN KEY (user_id,user_role) REFERENCES app_user(id,role)
);
CREATE TABLE instructor (
  user_id uuid PRIMARY KEY,
  user_role varchar(12) NOT NULL DEFAULT 'INSTRUCTOR' CHECK (user_role = 'INSTRUCTOR'),
  can_practice boolean NOT NULL DEFAULT true,
  can_theory boolean NOT NULL DEFAULT true,
  CHECK (can_practice OR can_theory),
  FOREIGN KEY (user_id,user_role) REFERENCES app_user(id,role)
);
CREATE TABLE auth_session (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_user(id),
  refresh_digest bytea NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE INDEX auth_user_idx ON auth_session(user_id, expires_at);
CREATE TABLE course (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(32) NOT NULL UNIQUE,
  name varchar(100) NOT NULL,
  practice_hours smallint NOT NULL CHECK (practice_hours BETWEEN 0 AND 500),
  theory_hours smallint NOT NULL CHECK (theory_hours BETWEEN 0 AND 500),
  fee_cop integer NOT NULL CHECK (fee_cop >= 0),
  enabled boolean NOT NULL DEFAULT true,
  CHECK (practice_hours + theory_hours > 0)
);
CREATE TABLE enrollment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES student(user_id),
  course_id uuid NOT NULL REFERENCES course(id),
  status varchar(12) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','COMPLETED','WITHDRAWN')),
  enrolled_on date NOT NULL DEFAULT (now() AT TIME ZONE 'America/Bogota')::date,
  fee_cop integer NOT NULL CHECK (fee_cop >= 0),
  version bigint NOT NULL DEFAULT 0,
  UNIQUE(id,student_id,course_id)
);
CREATE UNIQUE INDEX enrollment_active_uq ON enrollment(student_id,course_id) WHERE status='ACTIVE';
CREATE TABLE vehicle (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plate varchar(12) NOT NULL UNIQUE CHECK (plate = upper(btrim(plate)) AND plate <> ''),
  model varchar(80) NOT NULL,
  transmission varchar(10) NOT NULL CHECK (transmission IN ('MANUAL','AUTOMATIC')),
  odometer_km integer NOT NULL DEFAULT 0 CHECK (odometer_km >= 0),
  enabled boolean NOT NULL DEFAULT true,
  version bigint NOT NULL DEFAULT 0
);
-- Ventanas reales ya desplegadas, incluso si la UI permite repetirlas por semana.
CREATE TABLE work_window (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_id uuid NOT NULL REFERENCES instructor(user_id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  CHECK (ends_at > starts_at),
  CONSTRAINT work_no_overlap EXCLUDE USING gist
    (instructor_id WITH =, tstzrange(starts_at,ends_at,'[)') WITH &&)
);
CREATE INDEX work_lookup ON work_window(instructor_id,starts_at);
-- Un mismo calendario contiene las clases y los cierres. Los bloqueos no tienen curso.
CREATE TABLE calendar_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind varchar(18) NOT NULL CHECK (kind IN ('PRACTICE','THEORY','INSTRUCTOR_BLOCK','VEHICLE_BLOCK')),
  course_id uuid REFERENCES course(id),
  instructor_id uuid REFERENCES instructor(user_id),
  vehicle_id uuid REFERENCES vehicle(id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  capacity smallint NOT NULL DEFAULT 1 CHECK (capacity BETWEEN 1 AND 50),
  status varchar(12) NOT NULL DEFAULT 'PLANNED' CHECK (status IN ('PLANNED','FINISHED','CANCELLED')),
  note varchar(240),
  created_by uuid NOT NULL REFERENCES app_user(id),
  version bigint NOT NULL DEFAULT 0,
  CHECK (ends_at > starts_at),
  CHECK ((kind IN ('PRACTICE','THEORY') AND course_id IS NOT NULL AND instructor_id IS NOT NULL
          AND ends_at = starts_at + interval '60 minutes'
          AND ((kind='PRACTICE' AND vehicle_id IS NOT NULL AND capacity=1)
            OR (kind='THEORY' AND vehicle_id IS NULL AND capacity BETWEEN 2 AND 50)))
      OR (course_id IS NULL AND capacity=1 AND
          ((kind='INSTRUCTOR_BLOCK' AND instructor_id IS NOT NULL AND vehicle_id IS NULL)
          OR (kind='VEHICLE_BLOCK' AND instructor_id IS NULL AND vehicle_id IS NOT NULL)))),
  UNIQUE(id,course_id,starts_at,ends_at,capacity),
  CONSTRAINT teacher_busy EXCLUDE USING gist
    (instructor_id WITH =, tstzrange(starts_at,ends_at,'[)') WITH &&)
    WHERE (status <> 'CANCELLED' AND instructor_id IS NOT NULL),
  CONSTRAINT car_busy EXCLUDE USING gist
    (vehicle_id WITH =, tstzrange(starts_at,ends_at,'[)') WITH &&)
    WHERE (status <> 'CANCELLED' AND vehicle_id IS NOT NULL)
);
CREATE INDEX event_day_idx ON calendar_event(starts_at,kind) WHERE status='PLANNED';
CREATE INDEX event_instructor_idx ON calendar_event(instructor_id,starts_at);
CREATE INDEX event_vehicle_idx ON calendar_event(vehicle_id,starts_at);
-- Repetición deliberada de datos de la clase, protegida por dos claves foráneas.
-- Al mover, cancelar la reserva y crear su sustituta en la misma transacción.
CREATE TABLE booking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  enrollment_id uuid NOT NULL,
  student_id uuid NOT NULL,
  course_id uuid NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  capacity smallint NOT NULL,
  seat smallint NOT NULL CHECK (seat BETWEEN 1 AND capacity),
  status varchar(12) NOT NULL DEFAULT 'BOOKED' CHECK (status IN ('BOOKED','CANCELLED','ATTENDED','ABSENT')),
  replaces_id uuid UNIQUE REFERENCES booking(id),
  cancel_reason varchar(240),
  created_by uuid NOT NULL REFERENCES app_user(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  version bigint NOT NULL DEFAULT 0,
  CHECK (replaces_id IS NULL OR replaces_id <> id),
  CHECK (status <> 'CANCELLED' OR nullif(btrim(cancel_reason),'') IS NOT NULL),
  FOREIGN KEY (event_id,course_id,starts_at,ends_at,capacity)
    REFERENCES calendar_event(id,course_id,starts_at,ends_at,capacity),
  FOREIGN KEY (enrollment_id,student_id,course_id)
    REFERENCES enrollment(id,student_id,course_id),
  CONSTRAINT student_busy EXCLUDE USING gist
    (student_id WITH =, tstzrange(starts_at,ends_at,'[)') WITH &&)
    WHERE (status <> 'CANCELLED')
);
CREATE UNIQUE INDEX booking_seat_uq ON booking(event_id,seat) WHERE status <> 'CANCELLED';
CREATE INDEX booking_history_idx ON booking(student_id,starts_at DESC);
CREATE INDEX booking_balance_idx ON booking(enrollment_id,status);
CREATE TABLE evaluation (
  booking_id uuid PRIMARY KEY REFERENCES booking(id),
  comments varchar(1000) NOT NULL CHECK (btrim(comments)<>''),
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE skill_score (
  booking_id uuid NOT NULL REFERENCES evaluation(booking_id),
  skill varchar(20) NOT NULL CHECK (skill IN ('PARKING','SIGNALS','CONTROL','SLOPES','OBSERVATION')),
  score smallint NOT NULL CHECK (score BETWEEN 1 AND 5),
  PRIMARY KEY(booking_id,skill)
);
CREATE TABLE review (
  booking_id uuid PRIMARY KEY REFERENCES booking(id),
  stars smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment varchar(500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE notification (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_user(id),
  booking_id uuid REFERENCES booking(id),
  kind varchar(24) NOT NULL CHECK (kind IN ('BOOKED','CANCELLED','MOVED','REMINDER','EVALUATED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  UNIQUE(user_id,booking_id,kind)
);
CREATE INDEX inbox_idx ON notification(user_id,created_at DESC);
CREATE TABLE request_log (
  user_id uuid NOT NULL REFERENCES app_user(id),
  request_key uuid NOT NULL,
  fingerprint varchar(64) NOT NULL,
  http_status smallint CHECK (http_status BETWEEN 200 AND 299),
  resource_id uuid,
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id,request_key)
);
CREATE INDEX request_time_idx ON request_log(created_at);
CREATE TABLE audit_event (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES app_user(id),
  action varchar(48) NOT NULL,
  object_type varchar(32) NOT NULL,
  object_id uuid NOT NULL,
  request_id uuid NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details)='object'),
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_object_idx ON audit_event(object_type,object_id,occurred_at DESC);
-- Los totales se obtienen del historial. Son horas de 60 minutos por tipo y matrícula.
CREATE VIEW v_enrollment_hours AS
SELECT en.id AS enrollment_id, k.kind, k.target,
  count(*) FILTER (WHERE b.status='BOOKED' AND ev.kind=k.kind) AS reserved,
  count(*) FILTER (WHERE b.status='ATTENDED' AND ev.kind=k.kind) AS completed,
  k.target - count(*) FILTER (WHERE b.status IN ('BOOKED','ATTENDED') AND ev.kind=k.kind) AS available
FROM enrollment en JOIN course c ON en.course_id=c.id
CROSS JOIN LATERAL (VALUES ('PRACTICE',c.practice_hours),('THEORY',c.theory_hours)) k(kind,target)
LEFT JOIN booking b ON b.enrollment_id=en.id
LEFT JOIN calendar_event ev ON ev.id=b.event_id
GROUP BY en.id,k.kind,k.target;
