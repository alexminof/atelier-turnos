import type {
  Appointment,
  AppointmentStatus,
  AvailableSlot,
  ServiceCategory,
  Stylist,
} from '../types/salon';

const NON_BLOCKING_STATUSES = new Set<AppointmentStatus>([
  'cancelado',
  'no_asistio',
]);

export function parseTimeToMinutes(time: string): number {
  const [hoursStr, minutesStr] = time.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error(`Formato de hora inválido: "${time}"`);
  }
  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function intervalsOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && startB < endA;
}

export function isNonBlockingStatus(status: AppointmentStatus): boolean {
  return NON_BLOCKING_STATUSES.has(status);
}

export function getDayOfWeekFromDateString(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day).getDay();
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateString(dateStr: string, deltaDays: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  d.setDate(d.getDate() + deltaDays);
  return getLocalDateString(d);
}

export function isStylistWorkingInterval(
  stylist: Stylist,
  date: string,
  startMin: number,
  endMin: number,
): boolean {
  if (!stylist.active) return false;
  const dayOfWeek = getDayOfWeekFromDateString(date);
  if (!stylist.workDays.includes(dayOfWeek)) return false;

  const workStart = parseTimeToMinutes(stylist.workStart);
  const workEnd = parseTimeToMinutes(stylist.workEnd);
  if (startMin < workStart || endMin > workEnd) return false;

  if (stylist.breakStart && stylist.breakEnd) {
    const breakStart = parseTimeToMinutes(stylist.breakStart);
    const breakEnd = parseTimeToMinutes(stylist.breakEnd);
    if (intervalsOverlap(startMin, endMin, breakStart, breakEnd)) {
      return false;
    }
  }

  return true;
}

export function hasAppointmentConflict(params: {
  stylist: Stylist;
  date: string;
  startTime: string;
  durationMinutes: number;
  appointments: Appointment[];
  excludeAppointmentId?: string;
}): boolean {
  const {
    stylist,
    date,
    startTime,
    durationMinutes,
    appointments,
    excludeAppointmentId,
  } = params;

  const startMin = parseTimeToMinutes(startTime);
  const endMin = startMin + durationMinutes;

  if (!isStylistWorkingInterval(stylist, date, startMin, endMin)) {
    return true;
  }

  return appointments.some((appt) => {
    if (appt.id === excludeAppointmentId) return false;
    if (appt.stylistId !== stylist.id) return false;
    if (appt.date !== date) return false;
    if (isNonBlockingStatus(appt.status)) return false;

    const existingStart = parseTimeToMinutes(appt.startTime);
    const existingEnd = existingStart + appt.durationMinutes;
    return intervalsOverlap(startMin, endMin, existingStart, existingEnd);
  });
}

export function getAvailableSlots(params: {
  date: string;
  stylistId: string | 'any';
  durationMinutes: number;
  stylists: Stylist[];
  appointments: Appointment[];
  stepMinutes?: number;
  now?: Date;
}): AvailableSlot[] {
  const {
    date,
    stylistId,
    durationMinutes,
    stylists,
    appointments,
    stepMinutes = 30,
    now = new Date(),
  } = params;

  const candidateStylists =
    stylistId === 'any'
      ? stylists.filter((s) => s.active)
      : stylists.filter((s) => s.id === stylistId && s.active);

  if (candidateStylists.length === 0 || durationMinutes <= 0) {
    return [];
  }

  const minWorkStart = Math.min(
    ...candidateStylists.map((s) => parseTimeToMinutes(s.workStart)),
  );
  const maxWorkEnd = Math.max(
    ...candidateStylists.map((s) => parseTimeToMinutes(s.workEnd)),
  );

  const todayStr = getLocalDateString(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const isToday = date === todayStr;
  const isPastDate = date < todayStr;

  if (isPastDate) return [];

  const slots: AvailableSlot[] = [];

  for (
    let startMin = minWorkStart;
    startMin + durationMinutes <= maxWorkEnd;
    startMin += stepMinutes
  ) {
    if (isToday && startMin <= currentMinutes + 15) {
      continue;
    }

    const time = formatMinutesToTime(startMin);
    const availableStylistIds = candidateStylists
      .filter(
        (stylist) =>
          !hasAppointmentConflict({
            stylist,
            date,
            startTime: time,
            durationMinutes,
            appointments,
          }),
      )
      .map((stylist) => stylist.id);

    if (availableStylistIds.length > 0) {
      slots.push({ time, availableStylistIds });
    }
  }

  return slots;
}

/**
 * Selects the best available stylist when the client chooses "Any stylist".
 * Prioritizes specialty match for the requested service category, then balances daily workload.
 */
export function pickBestStylistForSlot(params: {
  availableStylistIds: string[];
  stylists: Stylist[];
  appointments: Appointment[];
  date: string;
  serviceCategory?: ServiceCategory;
}): string | null {
  const {
    availableStylistIds,
    stylists,
    appointments,
    date,
    serviceCategory,
  } = params;

  if (availableStylistIds.length === 0) return null;

  const dailyCounts = new Map<string, number>();
  for (const appt of appointments) {
    if (appt.date === date && !isNonBlockingStatus(appt.status)) {
      dailyCounts.set(appt.stylistId, (dailyCounts.get(appt.stylistId) ?? 0) + 1);
    }
  }

  const ranked = [...availableStylistIds].sort((idA, idB) => {
    const stylistA = stylists.find((s) => s.id === idA);
    const stylistB = stylists.find((s) => s.id === idB);

    if (serviceCategory && stylistA && stylistB) {
      const matchA = stylistA.specialties.includes(serviceCategory) ? 1 : 0;
      const matchB = stylistB.specialties.includes(serviceCategory) ? 1 : 0;
      if (matchA !== matchB) return matchB - matchA;
    }

    const loadA = dailyCounts.get(idA) ?? 0;
    const loadB = dailyCounts.get(idB) ?? 0;
    return loadA - loadB;
  });

  return ranked[0] ?? null;
}
