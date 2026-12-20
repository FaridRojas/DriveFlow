import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Api } from './api';
import { Desk } from './desk';
import { Catalog } from './catalog';
import { Attendance } from './attendance';
import { AvailabilityFilters } from './availability-filters';
import { Login } from './login';
import { Week } from './week';
import { Slot } from './booking';

const slot: Slot = {
  startsAt: '2027-01-05T08:00:00-05:00',
  endsAt: '2027-01-05T09:00:00-05:00',
  vehicleId: 'v',
  instructorId: 'i',
  teacher: 'Docente',
  eventId: null,
  model: 'Demo',
  transmission: 'MANUAL',
  seats: 1,
};
const booking = {
  ...slot,
  id: 'b',
  kind: 'PRACTICE',
  status: 'BOOKED',
  version: 2,
  enrollmentId: 'e',
};
const data: Record<string, unknown[]> = {
  notifications: [{ id: 'n', bookingId: 'b' }],
  'me/enrollments': [{ id: 'e', status: 'ACTIVE' }],
  'enrollments/e/progress': [{ kind: 'PRACTICE', available: 3 }],
  'availability/instructors': [{ id: 'i' }],
  'events/event/roster': [{ id: 'b' }],
  agenda: [booking],
  availability: [slot],
  enrollments: [{ id: 'e', studentId: 'a', courseId: 'c', status: 'ACTIVE' }],
  courses: [{ id: 'c', name: 'Curso' }],
  vehicles: [{ id: 'v', model: 'Demo' }],
  users: [
    { id: 'a', displayName: 'Alumno', role: 'STUDENT' },
    { id: 'i', displayName: 'Docente', role: 'INSTRUCTOR' },
  ],
};
const router = { url: '/alumno/inicio', navigateByUrl: vi.fn() };
const route = { snapshot: { params: {} as Record<string, string> } };
const api = {
  session: vi.fn(() => ({ id: 'a', role: 'STUDENT', displayName: 'Alumno' })),
  login: vi.fn(),
  logout: vi.fn(),
  renew: vi.fn(),
  all: vi.fn(async (path: string) => data[path.split('?')[0]] ?? []),
  call: vi.fn(async (path: string): Promise<any> => {
    if (path === 'events/event') return { version: 4, kind: 'PRACTICE', status: 'PLANNED' };
    if (path === 'bookings/b') return booking;
    if (path.endsWith('/review')) return { stars: 5 };
    if (path.endsWith('/evaluation')) return { comments: 'Práctica finalizada' };
    return { items: [], total: 0 };
  }),
};
function desk(role = 'STUDENT', url = '/alumno/inicio') {
  api.session.mockReturnValue({ id: 'a', role, displayName: 'Prueba' });
  router.url = url;
  return TestBed.runInInjectionContext(() => new Desk());
}
beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  route.snapshot.params = {};
  api.session.mockReturnValue({ id: 'a', role: 'STUDENT', displayName: 'Alumno' });

  TestBed.configureTestingModule({
    providers: [
      { provide: ChangeDetectorRef, useValue: { markForCheck: vi.fn(), detectChanges: vi.fn() } },
      { provide: Api, useValue: api },
      { provide: Router, useValue: router },
      { provide: ActivatedRoute, useValue: route },
    ],
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe('Portales', () => {
  it('carga el progreso y fechas locales y permite salir', async () => {
    const d = desk();
    await d.load();
    expect(d.hours[0]['available']).toBe(3);
    expect(d.unread).toBe(1);
    expect(d.fmt(slot.startsAt)).toContain('8:00');
    expect(d.cutoff(slot.startsAt)).toContain('8:00');
    expect(d.cop(950000)).toContain('950');
    expect(d.skillName('PARKING')).toContain('Estacionamiento');
    expect(d.upcoming.length + d.overdue.length).toBeLessThanOrEqual(1);
    await d.exit();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/acceso');
  });
  it('reserva y conserva una única clave', async () => {
    const d = desk('STUDENT', '/alumno/reservar');
    await d.load();
    d.choose(slot);
    expect(d.remaining()).toBe(2);
    const key = d.key;
    await d.reserve();
    expect(api.call).toHaveBeenCalledWith(
      'bookings',
      'POST',
      expect.objectContaining({ enrollmentId: 'e' }),
      { 'Idempotency-Key': key },
    );
    expect(d.selected).toBeNull();
    expect(d.message()).toContain('confirmada');
  });
  it('un resultado anterior no reemplaza el último filtro', async () => {
    const d = desk();
    d.en = 'e';
    let complete!: (v: unknown[]) => void;
    api.all.mockImplementationOnce(() => new Promise((r) => (complete = r)));
    const slow = d.search();
    await d.filter();
    complete([]);
    await slow;
    expect(d.slots).toEqual([slot]);
    d.filtered({
      kind: 'THEORY',
      date: '2027-02-01',
      week: false,
      transmission: '',
      instructor: '',
    });
    expect(d.kind).toBe('THEORY');
  });
  it('reabre opciones ante conflicto y comunica el error', async () => {
    const d = desk('STUDENT', '/alumno/reservar');
    await d.load();
    d.choose(slot);
    api.call.mockRejectedValueOnce(Object.assign(new Error('Ocupada'), { status: 409 }));
    await d.run(() => d.reserve());
    expect(d.selected).toBeNull();
    expect(d.message()).toBe('Ocupada');
    expect(d.slots).toHaveLength(1);
  });
  it('mueve sin gastar otra hora y cancela con versión', async () => {
    const d = desk('STUDENT', '/alumno/agenda');
    d.begin(booking, 'Mover');
    d.reason = 'Cambio';
    await d.confirmChange();
    d.choose(slot);
    expect(d.remaining()).toBe(3);
    await d.reserve();
    expect(api.call).toHaveBeenCalledWith(
      'bookings/b/move',
      'POST',
      expect.anything(),
      expect.objectContaining({ 'If-Match': '"2"' }),
    );
    d.begin(booking, 'Cancelar');
    d.reason = 'Motivo';
    await d.confirmChange();
    expect(d.message()).toContain('cancelada');
  });
  it('abre avisos y resultados y registra una reseña', async () => {
    const d = desk('STUDENT', '/avisos');
    await d.load();
    await d.openNotice(d.notices[0]);
    expect(d.detail?.['id']).toBe('b');
    await d.inspect({ ...booking, status: 'ATTENDED' });
    expect(d.detail?.['evaluation'].comments).toBeTruthy();
    await d.seeReview();
    expect(d.detail?.['review'].stars).toBe(5);
    await d.review();
    expect(d.detail).toBeNull();
  });
  it('consulta grupos y cierra la lista con la versión del evento', async () => {
    route.snapshot.params['id'] = 'event';
    const d = desk('INSTRUCTOR', '/instructor/clases/event');
    await d.load();
    expect(d.roster).toHaveLength(1);
    await d.close([{ bookingId: 'b', present: false }]);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/instructor/agenda');
  });
  it('restaura la búsqueda del titular sin compartirla con otro alumno', async () => {
    const d = desk('STUDENT', '/alumno/reservar');
    d.filtered({
      kind: 'PRACTICE',
      transmission: 'AUTOMATIC',
      instructor: 'i',
      week: true,
      date: d.date,
    });
    const next = desk('STUDENT', '/alumno/reservar');
    expect(next.transmission).toBe('AUTOMATIC');
    expect(next.week).toBe(true);
    expect(next.instructor).toBe('i');
    api.session.mockReturnValue({ id: 'z', role: 'STUDENT', displayName: 'Otro' });
    const other = TestBed.runInInjectionContext(() => new Desk());
    expect(other.transmission).toBe('');
  });
  it('administra filtros, matrículas e indicadores', async () => {
    const d = desk('ADMIN', '/admin/agenda');
    d.status = 'BOOKED';
    d.agendaTeacher = 'i';
    d.agendaVehicle = 'v';
    d.agendaFrom = '2027-01-01';
    d.agendaTo = '2027-02-01';
    await d.load();
    expect(api.all).toHaveBeenCalledWith(expect.stringContaining('instructorId=i'));
    expect(api.all).toHaveBeenCalledWith(expect.stringContaining('vehicleId=v'));
    d.reload();
    expect(desk('ADMIN', '/admin/agenda').agendaVehicle).toBe('v');
    const a = desk('ADMIN', '/admin/reservar');
    await a.load();
    expect(a.enrollments[0]['name']).toContain('Curso');
    const r = desk('ADMIN', '/admin/indicadores');
    await r.load();
    expect(r.auditTotal).toBe(0);
  });
  it('inicia sesión por rol y presenta fallos de acceso', async () => {
    const login = TestBed.createComponent(Login).componentInstance;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ status: 'UP' })),
    );
    await login.initialize();
    expect(login.health()).toContain('disponible');
    await login.enter();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/alumno/inicio');
    api.login.mockRejectedValueOnce(new Error('Rechazado'));
    await login.enter();
    expect(login.error()).toBe('Rechazado');
  });
  it('vuelve a consultar la agenda y desmonta el socket', async () => {
    vi.useFakeTimers();
    const socket = {
      send: vi.fn(),
      close: vi.fn(),
      onopen: vi.fn(),
      onmessage: vi.fn(),
      onclose: vi.fn(),
    };
    vi.stubGlobal(
      'WebSocket',
      class {
        constructor() {
          return socket;
        }
      },
    );
    api.call.mockResolvedValueOnce({ ticket: 'ejemplo' });
    const d = desk();
    d.ngOnInit();
    await vi.advanceTimersByTimeAsync(15);
    socket.onopen();
    expect(socket.send).toHaveBeenCalledWith('ejemplo');
    socket.onmessage({ data: 'ready' });
    socket.onmessage({ data: 'inbox.changed' });
    await vi.advanceTimersByTimeAsync(30000);
    expect(api.all.mock.calls.length).toBeGreaterThan(5);
    socket.onclose();
    d.ngOnDestroy();
    expect(socket.close).toHaveBeenCalled();
  });
});
describe('Formularios', () => {
  it('elimina la transmisión en teoría y fija la modalidad al mover', () => {
    const f = TestBed.createComponent(AvailabilityFilters).componentInstance;
    f.value = {
      kind: 'PRACTICE',
      date: '2027-03-05',
      transmission: 'MANUAL',
      instructor: '',
      week: false,
    };
    f.ngOnChanges();
    const emit = vi.spyOn(f.update, 'emit');
    f.form.controls.kind.setValue('THEORY');
    expect(emit).toHaveBeenCalledWith(expect.objectContaining({ transmission: '' }));
    f.moving = true;
    f.ngOnChanges();
    expect(f.form.controls.kind.disabled).toBe(true);
  });
  it('restaura el borrador de asistencia y valida las cinco notas', () => {
    const f = new Attendance();
    f.kind = 'PRACTICE';
    f.roster = [{ id: 'b', name: 'Alumno', status: 'BOOKED' }];
    f.draftKey = 'draft';
    f.ngOnChanges();
    f.submit();
    expect(f.error).toContain('asistencia');
    f.marks.at(0).patchValue({ state: 'yes', comments: 'Control' });
    f.submit();
    expect(f.error).toContain('cinco');
    f.marks.at(0).controls.scores.setValue([3, 4, 5, 3, 4]);
    const emit = vi.spyOn(f.closeClass, 'emit');
    f.submit();
    expect(emit).toHaveBeenCalledWith([expect.objectContaining({ present: true })]);
    const restored = new Attendance();
    restored.roster = f.roster;
    restored.draftKey = 'draft';
    restored.ngOnChanges();
    expect(restored.marks.at(0).controls.comments.value).toBe('Control');
    f.marks.at(0).controls.state.setValue('no');
    f.submit();
    expect(emit).toHaveBeenLastCalledWith([{ bookingId: 'b', present: false }]);
  });
  it('edita un catálogo y da de baja sin perder referencias', async () => {
    const c = TestBed.createComponent(Catalog).componentInstance;
    await c.load();
    expect(c.types).toContain('courses');
    expect(c.options(['id', 'Alumno', 'students'])).toHaveLength(1);
    expect(c.refName('students', 'a')).toBe('Alumno');
    c.type = 'vehicles';
    c.edit({ id: 'v', model: 'Demo' });
    await c.save();
    expect(c.message).toBe('Sin cambios.');
    c.form['model'] = 'Prueba';
    await c.save();
    expect(c.message).toBe('Guardado.');
    await c.retire({ id: 'v' });
    expect(api.call).toHaveBeenCalledWith('vehicles/v', 'PATCH', { enabled: false });
    c.type = 'enrollments';
    await c.retire({ id: 'e' });
    expect(api.call).toHaveBeenCalledWith('enrollments/e', 'PATCH', { status: 'WITHDRAWN' });
    c.type = 'windows';
    c.instructor = true;
    await c.load();
    c.edit({ id: 'w', startsAt: slot.startsAt, endsAt: slot.endsAt });
    expect(c.fmt(slot.startsAt)).toContain('8:00');
    c.form['endsAt'] = '2027-01-05T10:00';
    await c.save();
    await c.retire({ id: 'w' });
    expect(api.call).toHaveBeenCalledWith('windows/w', 'DELETE', undefined);
  });
  it('expone la semana con las clases autorizadas', () => {
    const w = new Week();
    w.allowMove = true;
    w.bookings = [booking];
    w.ngOnChanges();
    expect(w.options.events).toHaveLength(1);
    expect(w.options.timeZone).toBe('America/Bogota');
    const inspect = vi.spyOn(w.inspect, 'emit');
    const move = vi.spyOn(w.move, 'emit');
    const info = { event: { id: booking.id, startStr: '2027-01-06' }, revert: vi.fn() };
    w.options.eventClick?.(info as never);
    w.options.eventDrop?.(info as never);
    expect(inspect).toHaveBeenCalledWith(booking);
    expect(info.revert).toHaveBeenCalledOnce();
    expect(move).toHaveBeenCalledWith({ booking, day: '2027-01-06' });
  });
});
