import type { AppointmentStatus, ServiceCategory } from '../types/salon';
import { getLocalDateString, addDaysToDateString } from './availability';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateReadable(
  dateStr: string,
  referenceDate: string = getLocalDateString(),
): string {
  if (dateStr === referenceDate) return 'Hoy';
  if (dateStr === addDaysToDateString(referenceDate, 1)) return 'Mañana';
  if (dateStr === addDaysToDateString(referenceDate, -1)) return 'Ayer';

  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export const CATEGORY_META: Record<
  ServiceCategory,
  { label: string; badgeClass: string; dotClass: string }
> = {
  corte: {
    label: 'Corte & Estilo',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  color: {
    label: 'Coloración',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  barba: {
    label: 'Barbería',
    badgeClass: 'bg-stone-100 text-stone-800 border-stone-300',
    dotClass: 'bg-stone-700',
  },
  tratamiento: {
    label: 'Tratamientos',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
};

export const STATUS_META: Record<
  AppointmentStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  pendiente: {
    label: 'Pendiente',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  confirmado: {
    label: 'Confirmado',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  en_atencion: {
    label: 'En atención',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    dotClass: 'bg-violet-500',
  },
  completado: {
    label: 'Completado',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  cancelado: {
    label: 'Cancelado',
    badgeClass: 'bg-stone-100 text-stone-500 border-stone-200',
    dotClass: 'bg-stone-400',
  },
  no_asistio: {
    label: 'No asistió',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
};
