export type Kind = 'PRACTICE' | 'THEORY';
export interface Slot {
  startsAt: string;
  endsAt: string;
  vehicleId: string | null;
  instructorId: string;
  teacher: string;
  eventId: string | null;
  model: string | null;
  transmission: string | null;
  seats: number;
}
export interface Choice {
  kind: Kind;
  enrollmentId: string;
  startsAt?: string;
  instructorId?: string;
  vehicleId?: string;
  eventId?: string;
}
export function choice(enrollmentId: string, kind: string, slot: Slot): Choice {
  if (kind === 'PRACTICE' && slot.vehicleId)
    return {
      enrollmentId,
      kind,
      startsAt: slot.startsAt,
      instructorId: slot.instructorId,
      vehicleId: slot.vehicleId,
    };
  if (kind === 'THEORY' && slot.eventId) return { enrollmentId, kind, eventId: slot.eventId };
  throw Error('El horario no corresponde a la modalidad.');
}
export function availabilityQuery(
  enrollmentId: string,
  kind: string,
  date: string,
  week: boolean,
  transmission: string,
  instructor: string,
  replacing?: string,
) {
  const from = date + 'T00:00:00-05:00',
    to = new Date(Date.parse(from) + (week ? 7 : 1) * 86400000).toISOString();
  const query = new URLSearchParams({ from, to, enrollmentId, kind });
  if (kind === 'PRACTICE' && transmission) query.set('transmission', transmission);
  if (instructor) query.set('instructorId', instructor);
  if (replacing) query.set('replacingBookingId', replacing);
  return query.toString();
}
export const changeDeadline = (startsAt: string) =>
  new Date(Date.parse(startsAt) - 43200000).toISOString();
export const remainingAfter = (available: number, moving: boolean) => available - (moving ? 0 : 1);
export function mutationHeaders(key: string, version?: number): Record<string, string> {
  return {
    'Idempotency-Key': key,
    ...(version === undefined ? {} : { 'If-Match': '"' + version + '"' }),
  };
}
