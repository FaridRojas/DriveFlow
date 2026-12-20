import { OnInit, Component, ChangeDetectorRef, inject, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from './api';
const schemas: Record<string, string[][]> = {
  users: [
    ['displayName', 'Nombre'],
    ['email', 'Correo', 'email'],
    ['role', 'Perfil', 'STUDENT|INSTRUCTOR|ADMIN'],
    ['password', 'Contraseña', 'password'],
  ],
  courses: [
    ['code', 'Código'],
    ['name', 'Curso'],
    ['practiceHours', 'Horas prácticas', 'number'],
    ['theoryHours', 'Horas teóricas', 'number'],
    ['feeCop', 'Tarifa COP', 'number'],
  ],
  vehicles: [
    ['plate', 'Placa'],
    ['model', 'Modelo'],
    ['transmission', 'Transmisión', 'MANUAL|AUTOMATIC'],
    ['odometerKm', 'Kilometraje', 'number'],
  ],
  enrollments: [
    ['studentId', 'Estudiante', 'students'],
    ['courseId', 'Curso', 'courses'],
  ],
  windows: [
    ['instructorId', 'Instructor', 'teachers'],
    ['startsAt', 'Inicio', 'datetime-local'],
    ['endsAt', 'Fin', 'datetime-local'],
    ['repeatWeeks', 'Semanas', 'number'],
  ],
  blocks: [
    ['instructorId', 'Instructor', 'teachers'],
    ['vehicleId', 'Vehículo', 'vehicles'],
    ['startsAt', 'Inicio', 'datetime-local'],
    ['endsAt', 'Fin', 'datetime-local'],
    ['reason', 'Motivo'],
  ],
  'theory-sessions': [
    ['instructorId', 'Instructor', 'teachers'],
    ['courseId', 'Curso', 'courses'],
    ['startsAt', 'Inicio', 'datetime-local'],
    ['capacity', 'Plazas', 'number'],
  ],
};
const integerLimits: Record<string, [number, number]> = {
  odometerKm: [0, 2147483647],
  practiceHours: [0, 500],
  theoryHours: [0, 500],
  feeCop: [0, 2147483647],
  repeatWeeks: [1, 52],
  capacity: [2, 50],
};
type Row = Record<string, any>;
@Component({
  selector: 'df-catalog',
  imports: [FormsModule, RouterLink],
  template: ` <section class="panel">
    <h2>{{ instructor ? 'Disponibilidad' : 'Gestión de la academia' }}</h2>
    <label
      >Sección<select [(ngModel)]="type" (change)="page = 0; reset(); load()">
        @for (t of types; track t) {
          <option [value]="t">{{ names[t] }}</option>
        }
      </select></label
    >
    @if (!instructor && (type === 'windows' || type === 'vehicles')) {
      <p class="muted">
        Para las prácticas, DriveFlow combina cada jornada con los vehículos libres de la flota. El
        instructor y el vehículo quedan asignados al confirmar la reserva.
        <a routerLink="/admin/reservar">Reservar para un alumno</a>
      </p>
    }
    @if (!instructor || type !== 'theory-sessions') {
      <form (ngSubmit)="save()">
        <h3>{{ editing ? 'Editar registro' : 'Nuevo registro' }}</h3>
        @if (instructor) {
          <p class="muted">Los cambios se aplican a tu horario en Bogotá.</p>
        } @else if (type === 'blocks') {
          <p class="muted">
            Selecciona solo un instructor o un vehículo. Indica las horas de Bogotá.
          </p>
        }
        <div class="filters">
          @for (f of fields; track f[0]) {
            <label
              >{{ f[1] }}
              @if (options(f); as opts) {
                <select [(ngModel)]="form[f[0]]" [name]="f[0]">
                  <option value="">Seleccionar</option>
                  @for (o of opts; track o[0]) {
                    <option [value]="o[0]">{{ o[1] }}</option>
                  }
                </select>
              } @else if (f[2] === 'number') {
                <input
                  type="number"
                  step="1"
                  [min]="limits[f[0]][0]"
                  [max]="limits[f[0]][1]"
                  [required]="f[0] !== 'repeatWeeks'"
                  [(ngModel)]="form[f[0]]"
                  [name]="f[0]"
                />
              } @else {
                <input [type]="f[2] || 'text'" [(ngModel)]="form[f[0]]" [name]="f[0]" />
              }
            </label>
          }
        </div>
        <button [disabled]="busy">Guardar</button>
        @if (editing) {
          <button type="button" class="secondary" (click)="reset()">Volver</button>
        }
      </form>
    }
    <p role="status" aria-atomic="true" [class.conflict]="message.startsWith('Cruces')">
      {{ message }}
    </p>
    <div class="cards">
      @for (r of rows; track r['id']) {
        <article>
          <h3>
            {{
              r['displayName'] ||
                r['name'] ||
                r['model'] ||
                r['note'] ||
                (type === 'enrollments' ? refName('students', r['studentId']) : names[type])
            }}
          </h3>
          <p>
            {{
              r['email'] ||
                r['plate'] ||
                r['code'] ||
                (r['startsAt'] ? fmt(r['startsAt']) : '') ||
                r['status']
            }}
          </p>
          @if (calendar && r['endsAt']) {
            <p>Fin {{ fmt(r['endsAt']) }}</p>
            @if (r['instructorId']) {
              <p>{{ refName('teachers', r['instructorId']) }}</p>
            } @else if (r['vehicleId']) {
              <p>{{ refName('vehicles', r['vehicleId']) }}</p>
            }
          }
          <p>{{ r['enabled'] === false ? 'Inactivo' : '' }}</p>
          @if (type === 'windows' || (!calendar && type !== 'enrollments')) {
            <button class="secondary" (click)="edit(r)">Editar</button>
          }
          @if (instructor && type === 'theory-sessions') {
            <a [routerLink]="['/instructor/clases', r['id']]">Abrir clase</a>
          } @else {
            <button class="secondary" (click)="retire(r)">
              {{ calendar ? 'Retirar' : 'Desactivar' }}
            </button>
          }
        </article>
      }
    </div>
    <div class="actions">
      <button class="secondary" [disabled]="page === 0" (click)="page = page - 1; load()">
        Anterior</button
      ><button
        class="secondary"
        [disabled]="(page + 1) * size >= total"
        (click)="page = page + 1; load()"
      >
        Siguiente
      </button>
    </div>
  </section>`,
})
export class Catalog implements OnInit {
  @Input() instructor = false;
  readonly limits = integerLimits;
  api = inject(Api);
  cd = inject(ChangeDetectorRef);
  type = 'users';
  page = 0;
  size = 12;
  total = 0;
  original: Row = {};
  form: Row = {};
  editing = '';
  rows: Row[] = [];
  refs: Record<string, string[][]> = { teachers: [], students: [], courses: [], vehicles: [] };
  message = '';
  busy = false;
  names: Record<string, string> = {
    users: 'Personas',
    courses: 'Cursos',
    enrollments: 'Matrículas',
    vehicles: 'Flota',
    windows: 'Jornadas',
    blocks: 'Bloqueos',
    'theory-sessions': 'Sesiones teóricas',
  };
  get types() {
    return this.instructor ? ['windows', 'blocks', 'theory-sessions'] : Object.keys(schemas);
  }
  get calendar() {
    return ['windows', 'blocks', 'theory-sessions'].includes(this.type);
  }
  get fields() {
    if (this.editing && this.type === 'windows')
      return schemas[this.type].filter((f) => ['startsAt', 'endsAt'].includes(f[0]));
    if (this.instructor)
      return schemas[this.type].filter((f) => !['instructorId', 'vehicleId'].includes(f[0]));
    return schemas[this.type].filter(
      (f) => !this.editing || !['role', 'password', 'code'].includes(f[0]),
    );
  }
  reset() {
    this.form = {};
    this.editing = '';
    this.original = {};
    this.message = '';
  }
  ngOnInit() {
    if (this.instructor) this.type = 'windows';
    this.load();
  }
  options(f: string[]) {
    return this.refs[f[2]] ?? (f[2]?.includes('|') ? f[2].split('|').map((k) => [k, k]) : null);
  }
  async load() {
    try {
      if (!this.instructor) {
        const [u, c, v] = await Promise.all(
          ['users', 'courses', 'vehicles'].map((t) => this.api.all<Row>(t)),
        );
        this.refs = {
          students: u
            .filter((r) => r['role'] === 'STUDENT')
            .map((r) => [r['id'], r['displayName']]),
          teachers: u
            .filter((r) => r['role'] === 'INSTRUCTOR')
            .map((r) => [r['id'], r['displayName']]),
          courses: c.map((r) => [r['id'], r['name']]),
          vehicles: v.map((r) => [r['id'], r['plate'] + ' · ' + r['model']]),
        };
      } else
        this.refs = {
          teachers: [[this.api.session()!.id, this.api.session()!.displayName]],
          vehicles: [],
        };
      const data = await this.api.call<{ items: Row[]; total: number }>(
        this.type + '?page=' + this.page + '&size=' + this.size,
      );
      this.rows = data.items;
      this.total = data.total;
    } catch (e) {
      this.message = (e as Error).message;
    } finally {
      this.cd.markForCheck();
    }
  }
  fmt(t: string) {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'America/Bogota',
    }).format(new Date(t));
  }
  refName(key: string, id: string) {
    return this.refs[key]?.find((r) => r[0] === id)?.[1] ?? 'Matrícula';
  }
  edit(r: Row) {
    this.editing = r['id'];
    this.form = {};
    for (const [key] of this.fields) {
      this.form[key] = ['startsAt', 'endsAt'].includes(key)
        ? new Date(Date.parse(r[key]) - 5 * 3600000).toISOString().slice(0, 16)
        : r[key];
    }
    this.original = { ...this.form };
  }
  private checkNumber(key: string, label: string, value: unknown) {
    const [min, max] = this.limits[key];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
      throw new Error(
        `En ${label} escribe un número entero entre ${min} y ${max}, sin separadores.`,
      );
    }
  }
  private fieldsToSend() {
    const data = { ...this.form };
    for (const [key, label, type] of this.fields) {
      if (data[key] === '' || data[key] == null) {
        const required = key !== 'repeatWeeks' && (!this.editing || this.original[key] != null);
        if (type === 'number' && required) throw new Error(`Completa el campo ${label}.`);
        delete data[key];
      } else if (type === 'number') this.checkNumber(key, label, data[key]);
      else if (type === 'datetime-local') data[key] += ':00-05:00';
    }
    return data;
  }
  private command() {
    const data = this.fieldsToSend();
    if (this.editing && !this.calendar) {
      for (const key of Object.keys(data)) if (data[key] === this.original[key]) delete data[key];
      if (!Object.keys(data).length) return null;
    }
    if (this.instructor) data['instructorId'] = this.api.session()!.id;
    return data;
  }
  async save() {
    if (this.busy) return;
    this.busy = true;
    try {
      const data = this.command();
      if (!data) {
        this.message = 'Sin cambios.';
        return;
      }
      await this.api.call(
        this.type + (this.editing ? '/' + this.editing : ''),
        this.editing ? 'PATCH' : 'POST',
        data,
      );
      this.reset();
      this.message = 'Guardado.';
      await this.load();
    } catch (e) {
      this.message = (e as Error).message;
    } finally {
      this.busy = false;
      this.cd.markForCheck();
    }
  }
  async retire(r: Row) {
    const patch = this.type === 'enrollments' ? { status: 'WITHDRAWN' } : { enabled: false };
    try {
      await this.api.call(
        this.type + '/' + r['id'],
        this.calendar ? 'DELETE' : 'PATCH',
        this.calendar ? undefined : patch,
      );
      await this.load();
      this.message = 'Registro actualizado.';
    } catch (e) {
      this.message = (e as Error).message;
    }
    this.cd.markForCheck();
  }
}
