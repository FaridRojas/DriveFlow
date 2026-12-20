import { Attendance, AttendanceMark } from './attendance';
import { AvailabilityFilters, Filters } from './availability-filters';
import {
  availabilityQuery,
  choice,
  changeDeadline,
  mutationHeaders,
  remainingAfter,
  Slot,
} from './booking';
import { Week } from './week';
import { OnInit, OnDestroy, Component, inject, signal, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, ActivatedRoute } from '@angular/router';
import { Api } from './api';
import { Catalog } from './catalog';
type Row = Record<string, any>;
const DAY = 86400000;
export const today = (offset = 0) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(
    new Date(Date.now() + offset * DAY),
  );
export const label: Record<string, string> = {
  PRACTICE: 'Práctica',
  THEORY: 'Teoría',
  MANUAL: 'Manual',
  AUTOMATIC: 'Automático',
  BOOKED: 'Reservada',
  CANCELLED: 'Cancelada',
  ATTENDED: 'Asistió',
  ABSENT: 'Ausente',
  MOVED: 'Reprogramación',
  EVALUATED: 'Clase cerrada',
  REMINDER: 'Recordatorio',
  STUDENT: 'Estudiante',
  ADMIN: 'Administración',
  INSTRUCTOR: 'Instructor',
};
@Component({
  imports: [
    FormsModule,
    RouterLink,
    RouterLinkActive,
    Catalog,
    Week,
    AvailabilityFilters,
    Attendance,
  ],
  templateUrl: './desk.html',
})
export class Desk implements OnInit, OnDestroy {
  api = inject(Api);
  router = inject(Router);
  route = inject(ActivatedRoute);
  cd = inject(ChangeDetectorRef);
  user = this.api.session()!;
  page = this.router.url.split('?')[0].split('/').pop()!;
  role = this.user.role;
  label = label;
  links = this.navigation();
  private navigation() {
    if (this.role === 'ADMIN')
      return [
        ['Agenda', '/admin/agenda'],
        ['Reservar', '/admin/reservar'],
        ['Catálogos', '/admin/catalogos'],
        ['Indicadores', '/admin/indicadores'],
      ];
    if (this.role === 'INSTRUCTOR') return [['Mi agenda', '/instructor/agenda']];
    return [
      ['Inicio', '/alumno/inicio'],
      ['Reservar', '/alumno/reservar'],
      ['Mi agenda', '/alumno/agenda'],
    ];
  }
  title =
    this.links.find((l) => l[1] === this.router.url)?.[0] ??
    (this.page === 'avisos' ? 'Avisos' : 'Cerrar clase');
  date = localStorage.getItem('df-date') ?? today(1);
  private readonly filterKey = 'df-search/' + this.user.id + '/';
  kind = sessionStorage.getItem(this.filterKey + 'kind') ?? 'PRACTICE';
  transmission = sessionStorage.getItem(this.filterKey + 'transmission') ?? '';
  en = '';
  status = localStorage.getItem('df-status') ?? '';
  reason = '';
  key = '';
  week = sessionStorage.getItem(this.filterKey + 'week') === 'true';
  showCalendar = false;
  instructor = sessionStorage.getItem(this.filterKey + 'instructor') ?? '';
  generation = 0;
  agenda: Row[] = [];
  enrollments: Row[] = [];
  hours: Row[] = [];
  slots: Slot[] = [];
  notices: Row[] = [];
  unread = 0;
  async refreshInbox() {
    this.notices = await this.api.all<Row>('notifications');
    this.unread = this.notices.filter((n) => !n['readAt']).length;
    this.cd.markForCheck();
  }
  async openNotice(n: Row) {
    if (!n['readAt']) await this.read(n);
    await this.inspect(await this.api.call<Row>('bookings/' + n['bookingId']));
  }
  async seeReview() {
    this.detail!['review'] = await this.api.call('bookings/' + this.detail!['id'] + '/review');
  }

  roster: { id: string; name: string; status: string }[] = [];
  audit: Row[] = [];
  summary: Row = {};
  selected: Slot | null = null;
  change: Row | null = null;
  moving: Row | null = null;
  action = '';
  detail: Row | null = null;
  reviewStars = 5;
  reviewText = '';
  periodFrom = localStorage.getItem('df-report-from') ?? today(-7);
  periodTo = localStorage.getItem('df-report-to') ?? today(1);
  agendaFrom = localStorage.getItem('df-agenda-from') ?? '';
  agendaTo = localStorage.getItem('df-agenda-to') ?? '';
  vehicles: Row[] = [];
  agendaVehicle = sessionStorage.getItem(this.filterKey + 'vehicle') ?? '';
  agendaTeacher = localStorage.getItem('df-agenda-teacher') ?? '';
  latest: Row | null = null;
  now = Date.now();
  auditPage = 0;
  auditTotal = 0;
  get upcoming() {
    return this.agenda.filter(
      (b) => b['status'] === 'BOOKED' && Date.parse(b['startsAt']) >= this.now,
    );
  }
  get overdue() {
    return this.agenda.filter(
      (b) => b['status'] === 'BOOKED' && Date.parse(b['endsAt']) <= this.now,
    );
  }
  async reports() {
    const q = new URLSearchParams({
      from: this.periodFrom + 'T00:00:00-05:00',
      to: this.periodTo + 'T00:00:00-05:00',
    });
    this.summary = await this.api.call('reports/summary?' + q);
    const audit = await this.api.call<{ items: Row[]; total: number }>(
      'audit?' + q + '&size=15&page=' + this.auditPage,
    );
    this.audit = audit.items;
    this.auditTotal = audit.total;
    localStorage.setItem('df-report-from', this.periodFrom);
    localStorage.setItem('df-report-to', this.periodTo);
  }
  skills = [
    ['PARKING', 'Estacionamiento'],
    ['SIGNALS', 'Señalización'],
    ['CONTROL', 'Control'],
    ['SLOPES', 'Pendientes'],
    ['OBSERVATION', 'Observación'],
  ];
  busy = signal(false);
  message = signal('');
  timer?: ReturnType<typeof setInterval>;
  eventVersion = 0;
  eventKind = '';
  loaded = false;
  ngOnInit() {
    void this.connect();
    this.run(async () => {
      await this.load();
      this.loaded = true;
    });
    this.timer = setInterval(() => {
      if (
        !document.hidden &&
        !this.busy() &&
        !this.selected &&
        !this.change &&
        !this.route.snapshot.params['id']
      )
        this.run(() => this.load(), false);
    }, 30000);
  }
  socket?: WebSocket;
  retry?: ReturnType<typeof setTimeout>;
  stopped = false;
  delay = 500;
  async connect() {
    try {
      const { ticket } = await this.api.call<{ ticket: string }>('ws-ticket', 'POST', {});
      if (this.stopped) return;
      const ws = new WebSocket(
        (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws',
      );
      this.socket = ws;
      ws.onopen = () => ws.send(ticket);
      ws.onmessage = (e) => {
        if (e.data === 'inbox.changed') {
          void this.refreshInbox().catch(() => this.message.set('No se pudo actualizar el buzón.'));
          return;
        }
        if (e.data === 'ready') this.delay = 500;
        if (
          !document.hidden &&
          !this.selected &&
          !this.change &&
          !this.moving &&
          !this.route.snapshot.params['id']
        )
          this.run(() => this.load(), false);
      };
      ws.onclose = () => this.reconnect();
    } catch {
      this.reconnect();
    }
  }
  reconnect() {
    if (!this.stopped) {
      this.retry = setTimeout(() => this.connect(), this.delay);
      this.delay = Math.min(30000, this.delay * 2);
    }
  }
  ngOnDestroy() {
    this.stopped = true;
    clearInterval(this.timer);
    clearTimeout(this.retry);
    this.socket?.close();
  }
  cop(fee: number) {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(fee);
  }
  fmt(t: string) {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'America/Bogota',
    }).format(new Date(t));
  }
  async run(fn: () => Promise<void>, reset = true) {
    if (this.busy()) return;
    this.busy.set(true);
    if (reset) this.message.set('');
    try {
      await fn();
    } catch (e) {
      this.message.set((e as Error).message);
    } finally {
      this.busy.set(false);
      this.cd.markForCheck();
    }
  }
  async load() {
    await this.refreshInbox();
    if (this.page === 'catalogos' || this.page === 'avisos') return;
    if (this.page === 'indicadores') {
      await this.reports();
      return;
    }
    await this.loadEnrollments();
    if (this.page === 'reservar') {
      this.teachers = await this.api.all<Row>('availability/instructors');
      await this.search();
      return;
    }
    await this.loadAgenda();
  }
  private async loadEnrollments() {
    if (this.role === 'STUDENT') {
      this.enrollments = await this.api.all<Row>('me/enrollments');
      if (this.page === 'reservar')
        this.enrollments = this.enrollments.filter((e) => e['status'] === 'ACTIVE');
      if (!this.en) this.en = this.enrollments[0]?.['id'] ?? '';
      if (this.en) this.hours = await this.api.all<Row>('enrollments/' + this.en + '/progress');
    }
    if (this.page === 'reservar' && this.role === 'ADMIN') {
      const [en, users, courses] = await Promise.all(
        ['enrollments', 'users', 'courses'].map((path) => this.api.all<Row>(path)),
      );
      this.enrollments = en
        .filter((e) => e['status'] === 'ACTIVE')
        .map((e) => ({
          ...e,
          name:
            users.find((u) => u['id'] === e['studentId'])?.['displayName'] +
            ' · ' +
            courses.find((c) => c['id'] === e['courseId'])?.['name'],
        }));
      if (!this.en) this.en = this.enrollments[0]?.['id'] ?? '';
      if (this.en) this.hours = await this.api.all<Row>('enrollments/' + this.en + '/progress');
    }
  }
  private async agendaQuery() {
    const q = new URLSearchParams();
    this.now = Date.now();
    if (this.page === 'agenda') {
      if (this.status) q.set('status', this.status);
      if (this.agendaFrom) q.set('from', this.agendaFrom + 'T00:00:00-05:00');
      if (this.agendaTo) q.set('to', this.agendaTo + 'T00:00:00-05:00');
      if (this.role === 'ADMIN') {
        [this.teachers, this.vehicles] = await Promise.all([
          this.api.all<Row>('availability/instructors'),
          this.api.all<Row>('vehicles'),
        ]);
        if (this.agendaVehicle) q.set('vehicleId', this.agendaVehicle);
        if (this.agendaTeacher) q.set('instructorId', this.agendaTeacher);
      }
    }
    return q;
  }
  private async loadAgenda() {
    const q = await this.agendaQuery();
    this.agenda = await this.api.all<Row>('agenda?' + q);
    if (this.page === 'inicio') {
      const last = this.agenda
        .slice()
        .reverse()
        .find((b) => b['status'] === 'ATTENDED' && b['kind'] === 'PRACTICE');
      this.latest = last ? await this.api.call('bookings/' + last['id'] + '/evaluation') : null;
    }
    const event = this.route.snapshot.params['id'];
    if (event) {
      const ev = await this.api.call<Row>('events/' + event);
      this.eventKind = ev['kind'];
      this.eventVersion = ev['version'];
      this.finished = ev['status'] === 'FINISHED';
      this.roster = await this.api.all('events/' + event + '/roster');
    }
  }
  async search() {
    const generation = ++this.generation;
    this.slots = [];
    this.selected = null;
    if (!this.en) {
      this.slots = [];
      return;
    }
    localStorage.setItem('df-date', this.date);
    const q = availabilityQuery(
      this.en,
      this.kind,
      this.date,
      this.week,
      this.transmission,
      this.instructor,
      this.moving?.['id'],
    );
    const slots = await this.api.all<Slot>('availability?' + q);
    if (generation === this.generation) this.slots = slots;
  }
  choose(slot: Slot) {
    this.selected = slot;
    this.key = crypto.randomUUID();
    this.message.set('');
    setTimeout(() => document.getElementById('confirm-slot')?.focus());
  }
  headers(b?: Row) {
    return mutationHeaders(this.key, b?.['version']);
  }
  remaining() {
    return remainingAfter(
      Number(this.hours.find((h) => h['kind'] === this.kind)?.['available'] ?? 0),
      !!this.moving,
    );
  }
  cutoff(t: string) {
    return this.fmt(changeDeadline(t));
  }
  filtered(f: Filters) {
    Object.assign(this, f);
    if (!this.moving) {
      for (const key of ['kind', 'transmission', 'week', 'instructor'] as const) {
        sessionStorage.setItem(this.filterKey + key, String(f[key]));
      }
    }
    void this.filter();
  }
  async reserve() {
    if (!this.selected) return;
    const r = this.selected;
    const c = choice(this.en, this.kind, r);
    try {
      if (this.moving)
        await this.api.call(
          'bookings/' + this.moving['id'] + '/move',
          'POST',
          { reason: this.reason, destination: c },
          this.headers(this.moving),
        );
      else await this.api.call('bookings', 'POST', c, this.headers());
      this.selected = null;
      this.moving = null;
      this.message.set('Reserva confirmada. Puedes verla en tu agenda.');
      await this.load();
    } catch (e) {
      if ((e as { status?: number }).status === 409) await this.search();
      throw e;
    }
  }
  begin(b: Row, action: string) {
    this.change = b;
    this.action = action;
    this.reason = '';
    this.key = crypto.randomUUID();
    setTimeout(() => document.getElementById('reason')?.focus());
  }
  teachers: Row[] = [];
  async filter() {
    try {
      await this.search();
    } catch (e) {
      this.message.set((e as Error).message);
    }
    this.cd.markForCheck();
  }
  async confirmChange() {
    const b = this.change!;
    if (this.action === 'Mover') {
      this.moving = b;
      this.selected = null;
      this.en = b['enrollmentId'];
      this.kind = b['kind'];
      this.change = null;
      this.hours = await this.api.all<Row>('enrollments/' + this.en + '/progress');
      this.teachers = await this.api.all<Row>('availability/instructors');
      await this.search();
      return;
    }
    await this.api.call(
      'bookings/' + b['id'] + '/cancel',
      'POST',
      { reason: this.reason },
      this.headers(b),
    );
    this.change = null;
    await this.load();
    this.message.set('Reserva cancelada.');
  }
  finished = false;
  closeKey = '';
  closeBody = '';
  get draftKey() {
    return 'df-attendance/' + this.user.id + '/' + this.route.snapshot.params['id'];
  }
  async close(marks: AttendanceMark[]) {
    const body = JSON.stringify(marks);
    if (body !== this.closeBody) {
      this.closeKey = crypto.randomUUID();
      this.closeBody = body;
    }
    await this.api.call(
      'events/' + this.route.snapshot.params['id'] + '/close',
      'POST',
      { marks },
      { 'Idempotency-Key': this.closeKey, 'If-Match': '"' + this.eventVersion + '"' },
    );
    sessionStorage.removeItem(this.draftKey);
    await this.router.navigateByUrl('/instructor/agenda');
  }
  skillName(code: string) {
    return this.skills.find((s) => s[0] === code)?.[1] ?? code;
  }
  async read(n: Row) {
    await this.api.call('notifications/' + n['id'], 'PATCH');
    await this.load();
  }
  async inspect(b: Row) {
    this.detail = { ...b };
    setTimeout(() => document.getElementById('detail')?.focus());
    if (b['status'] === 'ATTENDED' && b['kind'] === 'PRACTICE')
      this.detail['evaluation'] = await this.api.call('bookings/' + b['id'] + '/evaluation');
  }
  async review() {
    await this.api.call('bookings/' + this.detail!['id'] + '/review', 'POST', {
      stars: this.reviewStars,
      comment: this.reviewText,
    });
    this.message.set('Reseña guardada.');
    this.detail = null;
  }
  reload() {
    sessionStorage.setItem(this.filterKey + 'vehicle', this.agendaVehicle);
    localStorage.setItem('df-agenda-teacher', this.agendaTeacher);
    localStorage.setItem('df-agenda-from', this.agendaFrom);
    localStorage.setItem('df-agenda-to', this.agendaTo);
    localStorage.setItem('df-status', this.status);
    this.run(() => this.load());
  }
  async exit() {
    await this.api.logout();
    await this.router.navigateByUrl('/acceso');
  }
}
