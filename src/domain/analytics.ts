import type {
  Appointment,
  Service,
  ServiceCategory,
  Stylist,
} from '../types/salon';
import {
  addDaysToDateString,
  getDayOfWeekFromDateString,
  isNonBlockingStatus,
  parseTimeToMinutes,
} from './availability';

export interface DailySeriesPoint {
  date: string;
  label: string;
  revenue: number;
  appointments: number;
}

export interface CategoryStat {
  category: ServiceCategory;
  count: number;
  revenue: number;
  percentage: number;
}

export interface StylistPerformance {
  stylist: Stylist;
  todayCount: number;
  weekRevenue: number;
}

export interface DashboardMetrics {
  todayTotalAppointments: number;
  todayConfirmedOrDone: number;
  todayPendingCount: number;
  todayEstimatedRevenue: number;
  todayCollectedRevenue: number;
  todayOccupancyPercent: number;
  weekRevenue: number;
  previousWeekRevenue: number;
  weekRevenueDeltaPercent: number;
  uniqueClientsCount: number;
  last7Days: DailySeriesPoint[];
  categoryBreakdown: CategoryStat[];
  stylistPerformance: StylistPerformance[];
}

const SHORT_DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function getStylistDailyCapacityMinutes(stylist: Stylist, date: string): number {
  if (!stylist.active) return 0;
  const dow = getDayOfWeekFromDateString(date);
  if (!stylist.workDays.includes(dow)) return 0;

  const total =
    parseTimeToMinutes(stylist.workEnd) - parseTimeToMinutes(stylist.workStart);
  const breakMinutes =
    stylist.breakStart && stylist.breakEnd
      ? parseTimeToMinutes(stylist.breakEnd) -
        parseTimeToMinutes(stylist.breakStart)
      : 0;

  return Math.max(0, total - breakMinutes);
}

export function computeDashboardMetrics(params: {
  appointments: Appointment[];
  stylists: Stylist[];
  services: Service[];
  referenceDate: string;
}): DashboardMetrics {
  const { appointments, stylists, services, referenceDate } = params;

  const activeAppointments = appointments.filter(
    (a) => !isNonBlockingStatus(a.status),
  );

  const todayActive = activeAppointments.filter((a) => a.date === referenceDate);
  const todayTotalAppointments = todayActive.length;
  const todayConfirmedOrDone = todayActive.filter(
    (a) =>
      a.status === 'confirmado' ||
      a.status === 'en_atencion' ||
      a.status === 'completado',
  ).length;
  const todayPendingCount = todayActive.filter(
    (a) => a.status === 'pendiente',
  ).length;

  const todayEstimatedRevenue = todayActive.reduce((sum, a) => sum + a.price, 0);
  const todayCollectedRevenue = todayActive
    .filter((a) => a.status === 'completado')
    .reduce((sum, a) => sum + a.price, 0);

  const totalCapacityMinutes = stylists.reduce(
    (sum, s) => sum + getStylistDailyCapacityMinutes(s, referenceDate),
    0,
  );
  const todayBookedMinutes = todayActive.reduce(
    (sum, a) => sum + a.durationMinutes,
    0,
  );
  const todayOccupancyPercent =
    totalCapacityMinutes > 0
      ? Math.min(100, Math.round((todayBookedMinutes / totalCapacityMinutes) * 100))
      : 0;

  // Last 7 days (from referenceDate - 6 to referenceDate)
  const last7Days: DailySeriesPoint[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const date = addDaysToDateString(referenceDate, offset);
    const dayAppts = activeAppointments.filter((a) => a.date === date);
    const dow = getDayOfWeekFromDateString(date);
    last7Days.push({
      date,
      label: offset === 0 ? 'Hoy' : SHORT_DAY_NAMES[dow],
      revenue: dayAppts.reduce((sum, a) => sum + a.price, 0),
      appointments: dayAppts.length,
    });
  }

  const weekStart = addDaysToDateString(referenceDate, -6);
  const prevWeekStart = addDaysToDateString(referenceDate, -13);
  const prevWeekEnd = addDaysToDateString(referenceDate, -7);

  const weekAppts = activeAppointments.filter(
    (a) => a.date >= weekStart && a.date <= referenceDate,
  );
  const prevWeekAppts = activeAppointments.filter(
    (a) => a.date >= prevWeekStart && a.date <= prevWeekEnd,
  );

  const weekRevenue = weekAppts.reduce((sum, a) => sum + a.price, 0);
  const previousWeekRevenue = prevWeekAppts.reduce((sum, a) => sum + a.price, 0);

  const weekRevenueDeltaPercent =
    previousWeekRevenue > 0
      ? Math.round(((weekRevenue - previousWeekRevenue) / previousWeekRevenue) * 100)
      : weekRevenue > 0
        ? 100
        : 0;

  // Category breakdown across week
  const serviceMap = new Map(services.map((s) => [s.id, s]));
  const categories: ServiceCategory[] = ['corte', 'color', 'barba', 'tratamiento'];
  const totalWeekCount = weekAppts.length;

  const categoryBreakdown: CategoryStat[] = categories.map((cat) => {
    const matching = weekAppts.filter(
      (a) => serviceMap.get(a.serviceId)?.category === cat,
    );
    return {
      category: cat,
      count: matching.length,
      revenue: matching.reduce((sum, a) => sum + a.price, 0),
      percentage:
        totalWeekCount > 0
          ? Math.round((matching.length / totalWeekCount) * 100)
          : 0,
    };
  });

  const stylistPerformance: StylistPerformance[] = stylists.map((stylist) => ({
    stylist,
    todayCount: todayActive.filter((a) => a.stylistId === stylist.id).length,
    weekRevenue: weekAppts
      .filter((a) => a.stylistId === stylist.id)
      .reduce((sum, a) => sum + a.price, 0),
  }));

  const uniqueClientsCount = new Set(
    activeAppointments.map((a) => a.clientPhone.trim()),
  ).size;

  return {
    todayTotalAppointments,
    todayConfirmedOrDone,
    todayPendingCount,
    todayEstimatedRevenue,
    todayCollectedRevenue,
    todayOccupancyPercent,
    weekRevenue,
    previousWeekRevenue,
    weekRevenueDeltaPercent,
    uniqueClientsCount,
    last7Days,
    categoryBreakdown,
    stylistPerformance,
  };
}
