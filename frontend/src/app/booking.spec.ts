import {
  availabilityQuery,
  changeDeadline,
  choice,
  mutationHeaders,
  remainingAfter,
  Slot,
} from './booking';
const slot: Slot = {
  startsAt: '2027-01-05T08:00:00-05:00',
  endsAt: '2027-01-05T09:00:00-05:00',
  vehicleId: 'car',
  instructorId: 'teacher',
  teacher: 'Docente',
  eventId: null,
  model: 'Demo',
  transmission: 'MANUAL',
  seats: 1,
};
describe('Reserva y cambio', () => {
  it('confirma práctica sin aceptar fin ni saldo del cliente', () =>
    expect(choice('en', 'PRACTICE', slot)).toEqual({
      enrollmentId: 'en',
      kind: 'PRACTICE',
      startsAt: slot.startsAt,
      instructorId: 'teacher',
      vehicleId: 'car',
    }));
  it('limpia los recursos de práctica para teoría', () =>
    expect(choice('en', 'THEORY', { ...slot, eventId: 'theory' })).toEqual({
      enrollmentId: 'en',
      kind: 'THEORY',
      eventId: 'theory',
    }));
  it('rechaza selección caducada al cambiar modalidad', () =>
    expect(() => choice('en', 'THEORY', slot)).toThrow());
  it('conserva saldo al mover incluso si ya está agotado', () => {
    expect(remainingAfter(0, true)).toBe(0);
    expect(remainingAfter(3, false)).toBe(2);
  });
  it('calcula límite de 12 h con offset', () =>
    expect(changeDeadline(slot.startsAt)).toBe('2027-01-05T01:00:00.000Z'));
  it('pide semana completa y filtra vehículo y docente', () => {
    const q = new URLSearchParams(
      availabilityQuery('en', 'PRACTICE', '2027-01-05', true, 'MANUAL', 'teacher', 'old'),
    );
    expect(q.get('to')).toBe('2027-01-12T05:00:00.000Z');
    expect(q.get('instructorId')).toBe('teacher');
    expect(q.get('transmission')).toBe('MANUAL');
    expect(q.get('replacingBookingId')).toBe('old');
  });
  it('pide día de teoría sin transmisión', () => {
    const q = new URLSearchParams(
      availabilityQuery('en', 'THEORY', '2027-01-05', false, 'MANUAL', ''),
    );
    expect(q.get('to')).toBe('2027-01-06T05:00:00.000Z');
    expect(q.has('transmission')).toBeFalsy();
  });
  it('usa la versión de origen solo para cambio', () => {
    expect(mutationHeaders('k')).toEqual({ 'Idempotency-Key': 'k' });
    expect(mutationHeaders('k', 0)['If-Match']).toBe('"0"');
  });
});
