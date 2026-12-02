import { describe, expect, it } from 'vitest';
import {
  getAvailableSlots,
  hasAppointmentConflict,
  intervalsOverlap,
  pickBestStylistForSlot,
} from '../availability';
import type { Appointment, Stylist } from '../../types/salon';

const stylists: Stylist[] = [
  {
    id: 'sty-1',
    name: 'Valentina Ríos',
    role: 'Colorista',
    specialties: ['color', 'corte'],
    avatarColor: 'bg-amber-600',
    bio: '',
    workStart: '09:00',
    workEnd: '18:00',
    breakStart: '13:00',
    breakEnd: '14:00',
    workDays: [1, 2, 3, 4, 5],
    rating: 4.9,
    active: true,
  },
  {
    id: 'sty-2',
    name: 'Mateo Navarro',
    role: 'Barber',
    specialties: ['barba', 'corte'],
    avatarColor: 'bg-stone-800',
    bio: '',
    workStart: '09:00',
    workEnd: '18:00',
    breakStart: '13:00',
    breakEnd: '14:00',
    workDays: [1, 2, 3, 4, 5],
    rating: 4.8,
    active: true,
  },
];

describe('availability domain logic', () => {
  it('detects overlapping intervals accurately without false positives on adjacent boundaries', () => {
    expect(intervalsOverlap(540, 600, 570, 630)).toBe(true);
    expect(intervalsOverlap(540, 600, 600, 660)).toBe(false);
  });

  it('rejects appointments during stylist lunch break or outside working hours', () => {
    const breakConflict = hasAppointmentConflict({
      stylist: stylists[0],
      date: '2026-12-07', // Monday
      startTime: '12:30',
      durationMinutes: 60, // 12:30 - 13:30 overlaps 13:00 - 14:00
      appointments: [],
    });
    expect(breakConflict).toBe(true);

    const afterHoursConflict = hasAppointmentConflict({
      stylist: stylists[0],
      date: '2026-12-07',
      startTime: '17:30',
      durationMinutes: 60, // 17:30 - 18:30 exceeds 18:00
      appointments: [],
    });
    expect(afterHoursConflict).toBe(true);
  });

  it('ignores cancelled appointments when checking slot availability', () => {
    const appointments: Appointment[] = [
      {
        id: 'a-1',
        code: 'AT-1001',
        clientId: 'c-1',
        clientName: 'Test',
        clientPhone: '1155554444',
        stylistId: 'sty-1',
        serviceId: 's-1',
        date: '2026-12-07',
        startTime: '10:00',
        durationMinutes: 60,
        price: 15000,
        status: 'cancelado',
        source: 'web',
        createdAt: '2026-12-01',
      },
    ];

    const slots = getAvailableSlots({
      date: '2026-12-07',
      stylistId: 'sty-1',
      durationMinutes: 60,
      stylists,
      appointments,
      now: new Date(2026, 11, 2, 9, 0),
    });

    expect(slots.some((s) => s.time === '10:00')).toBe(true);
  });

  it('prioritizes specialist stylist when client selects any professional', () => {
    const picked = pickBestStylistForSlot({
      availableStylistIds: ['sty-1', 'sty-2'],
      stylists,
      appointments: [],
      date: '2026-12-07',
      serviceCategory: 'barba',
    });

    expect(picked).toBe('sty-2');
  });
});
