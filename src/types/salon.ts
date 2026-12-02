export type ServiceCategory = 'corte' | 'color' | 'barba' | 'tratamiento';

export type AppointmentStatus =
  | 'pendiente'
  | 'confirmado'
  | 'en_atencion'
  | 'completado'
  | 'cancelado'
  | 'no_asistio';

export type BookingSource = 'web' | 'recepcion';

export interface Service {
  id: string;
  name: string;
  description: string;
  category: ServiceCategory;
  durationMinutes: number;
  price: number;
  active: boolean;
}

export interface Stylist {
  id: string;
  name: string;
  role: string;
  specialties: ServiceCategory[];
  avatarColor: string;
  bio: string;
  workStart: string; // HH:mm
  workEnd: string; // HH:mm
  breakStart?: string; // HH:mm
  breakEnd?: string; // HH:mm
  workDays: number[]; // 0 (Dom) - 6 (Sab)
  rating: number;
  active: boolean;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  code: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  stylistId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  price: number;
  status: AppointmentStatus;
  notes?: string;
  source: BookingSource;
  createdAt: string;
}

export interface SalonDataSnapshot {
  version: number;
  services: Service[];
  stylists: Stylist[];
  clients: Client[];
  appointments: Appointment[];
}

export interface AvailableSlot {
  time: string;
  availableStylistIds: string[];
}
