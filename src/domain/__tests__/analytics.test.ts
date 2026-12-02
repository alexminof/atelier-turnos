import { describe, expect, it } from 'vitest';
import { computeDashboardMetrics } from '../analytics';
import type { Appointment, Service, Stylist } from '../../types/salon';

const stylists: Stylist[] = [
  {
    id: 'sty-1',
    name: 'Valentina',
    role: 'Estilista',
    specialties: ['corte'],
    avatarColor: 'bg-amber-600',
    bio: '',
    workStart: '09:00',
    workEnd: '17:00', // 8h = 480m
    workDays: [0, 1, 2, 3, 4, 5, 6],
    rating: 4.9,
    active: true,
  },
];

const services: Service[] = [
  {
    id: 'srv-1',
    name: 'Corte',
    description: '',
    category: 'corte',
    durationMinutes: 60,
    price: 20000,
    active: true,
  },
];

describe('analytics domain logic', () => {
  it('excludes cancelled and no_asistio appointments from revenue and occupancy', () => {
    const appointments: Appointment[] = [
      {
        id: '1',
        code: 'AT-1',
        clientId: 'c1',
        clientName: 'Ana',
        clientPhone: '11111111',
        stylistId: 'sty-1',
        serviceId: 'srv-1',
        date: '2026-12-02',
        startTime: '10:00',
        durationMinutes: 60,
        price: 20000,
        status: 'completado',
        source: 'web',
        createdAt: '2026-12-01',
      },
      {
        id: '2',
        code: 'AT-2',
        clientId: 'c2',
        clientName: 'Luis',
        clientPhone: '22222222',
        stylistId: 'sty-1',
        serviceId: 'srv-1',
        date: '2026-12-02',
        startTime: '11:00',
        durationMinutes: 60,
        price: 20000,
        status: 'cancelado',
        source: 'web',
        createdAt: '2026-12-01',
      },
      {
        id: '3',
        code: 'AT-3',
        clientId: 'c3',
        clientName: 'Sol',
        clientPhone: '33333333',
        stylistId: 'sty-1',
        serviceId: 'srv-1',
        date: '2026-12-02',
        startTime: '12:00',
        durationMinutes: 60,
        price: 20000,
        status: 'confirmado',
        source: 'recepcion',
        createdAt: '2026-12-01',
      },
    ];

    const metrics = computeDashboardMetrics({
      appointments,
      stylists,
      services,
      referenceDate: '2026-12-02',
    });

    expect(metrics.todayTotalAppointments).toBe(2);
    expect(metrics.todayEstimatedRevenue).toBe(40000);
    expect(metrics.todayCollectedRevenue).toBe(20000);
    expect(metrics.todayOccupancyPercent).toBe(25); // 120m / 480m
  });
});
