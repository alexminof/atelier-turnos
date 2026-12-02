import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getLocalDateString,
  hasAppointmentConflict,
} from '../domain/availability';
import { loadSalonData, resetSalonData, saveSalonData } from '../data/storage';
import type {
  Appointment,
  AppointmentStatus,
  BookingSource,
  Client,
  SalonDataSnapshot,
  Service,
} from '../types/salon';

export interface CreateAppointmentInput {
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  stylistId: string;
  serviceId: string;
  date: string;
  startTime: string;
  notes?: string;
  source: BookingSource;
  status?: AppointmentStatus;
}

export type CreateAppointmentResult =
  | { ok: true; appointment: Appointment }
  | { ok: false; error: string };

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface SalonContextValue {
  data: SalonDataSnapshot;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (text: string, type?: ToastMessage['type']) => void;
  createAppointment: (input: CreateAppointmentInput) => CreateAppointmentResult;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  updateAppointment: (
    id: string,
    patch: Partial<Pick<Appointment, 'date' | 'startTime' | 'stylistId' | 'serviceId' | 'notes' | 'status'>>,
  ) => { ok: boolean; error?: string };
  upsertService: (service: Omit<Service, 'id'> & { id?: string }) => void;
  toggleServiceActive: (id: string) => void;
  upsertClient: (client: Omit<Client, 'id' | 'createdAt'> & { id?: string }) => void;
  toggleStylistActive: (id: string) => void;
  handleResetDemo: () => void;
}

const SalonContext = createContext<SalonContextValue | null>(null);

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function generateBookingCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `AT-${num}`;
}

export const SalonProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [data, setData] = useState<SalonDataSnapshot>(() => loadSalonData());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveSalonData(data);
  }, [data]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'success') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { id, type, text }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  const createAppointment = useCallback(
    (input: CreateAppointmentInput): CreateAppointmentResult => {
      const service = data.services.find((s) => s.id === input.serviceId);
      const stylist = data.stylists.find((s) => s.id === input.stylistId);

      if (!service || !stylist) {
        return {
          ok: false,
          error: 'El servicio o estilista seleccionado no es válido.',
        };
      }

      const conflict = hasAppointmentConflict({
        stylist,
        date: input.date,
        startTime: input.startTime,
        durationMinutes: service.durationMinutes,
        appointments: data.appointments,
      });

      if (conflict) {
        return {
          ok: false,
          error:
            'Ese horario ya no está disponible para el profesional seleccionado. Elige otro horario.',
        };
      }

      const normalizedPhone = input.clientPhone.replace(/\D/g, '');
      const existingClient = data.clients.find(
        (c) => c.phone.replace(/\D/g, '') === normalizedPhone,
      );

      const clientId = existingClient?.id ?? generateId('cli');
      const newClient: Client | null = existingClient
        ? null
        : {
            id: clientId,
            name: input.clientName.trim(),
            phone: input.clientPhone.trim(),
            email: input.clientEmail?.trim() || undefined,
            createdAt: getLocalDateString(),
          };

      const appointment: Appointment = {
        id: generateId('apt'),
        code: generateBookingCode(),
        clientId,
        clientName: input.clientName.trim(),
        clientPhone: input.clientPhone.trim(),
        clientEmail: input.clientEmail?.trim() || undefined,
        stylistId: stylist.id,
        serviceId: service.id,
        date: input.date,
        startTime: input.startTime,
        durationMinutes: service.durationMinutes,
        price: service.price,
        status: input.status ?? (input.source === 'recepcion' ? 'confirmado' : 'pendiente'),
        notes: input.notes?.trim() || undefined,
        source: input.source,
        createdAt: getLocalDateString(),
      };

      setData((prev) => ({
        ...prev,
        clients: newClient ? [newClient, ...prev.clients] : prev.clients,
        appointments: [appointment, ...prev.appointments],
      }));

      return { ok: true, appointment };
    },
    [data.appointments, data.clients, data.services, data.stylists],
  );

  const updateAppointmentStatus = useCallback(
    (id: string, status: AppointmentStatus) => {
      setData((prev) => ({
        ...prev,
        appointments: prev.appointments.map((apt) =>
          apt.id === id ? { ...apt, status } : apt,
        ),
      }));
      pushToast('Estado del turno actualizado.');
    },
    [pushToast],
  );

  const updateAppointment = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          Appointment,
          'date' | 'startTime' | 'stylistId' | 'serviceId' | 'notes' | 'status'
        >
      >,
    ): { ok: boolean; error?: string } => {
      const current = data.appointments.find((a) => a.id === id);
      if (!current) return { ok: false, error: 'Turno no encontrado.' };

      const nextStylistId = patch.stylistId ?? current.stylistId;
      const nextServiceId = patch.serviceId ?? current.serviceId;
      const nextDate = patch.date ?? current.date;
      const nextStartTime = patch.startTime ?? current.startTime;

      const stylist = data.stylists.find((s) => s.id === nextStylistId);
      const service = data.services.find((s) => s.id === nextServiceId);
      if (!stylist || !service) {
        return { ok: false, error: 'Servicio o estilista inválido.' };
      }

      const scheduleChanged =
        nextStylistId !== current.stylistId ||
        nextServiceId !== current.serviceId ||
        nextDate !== current.date ||
        nextStartTime !== current.startTime;

      if (scheduleChanged) {
        const conflict = hasAppointmentConflict({
          stylist,
          date: nextDate,
          startTime: nextStartTime,
          durationMinutes: service.durationMinutes,
          appointments: data.appointments,
          excludeAppointmentId: id,
        });
        if (conflict) {
          return {
            ok: false,
            error: 'El nuevo horario entra en conflicto con otro turno o descanso.',
          };
        }
      }

      setData((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === id
            ? {
                ...a,
                ...patch,
                durationMinutes: service.durationMinutes,
                price: service.price,
              }
            : a,
        ),
      }));
      pushToast('Turno actualizado correctamente.');
      return { ok: true };
    },
    [data.appointments, data.services, data.stylists, pushToast],
  );

  const upsertService = useCallback(
    (input: Omit<Service, 'id'> & { id?: string }) => {
      setData((prev) => {
        if (input.id) {
          return {
            ...prev,
            services: prev.services.map((s) =>
              s.id === input.id ? { ...s, ...input, id: s.id } : s,
            ),
          };
        }
        const created: Service = {
          ...input,
          id: generateId('srv'),
        };
        return {
          ...prev,
          services: [...prev.services, created],
        };
      });
      pushToast(input.id ? 'Servicio actualizado.' : 'Servicio creado.');
    },
    [pushToast],
  );

  const toggleServiceActive = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      services: prev.services.map((s) =>
        s.id === id ? { ...s, active: !s.active } : s,
      ),
    }));
  }, []);

  const upsertClient = useCallback(
    (input: Omit<Client, 'id' | 'createdAt'> & { id?: string }) => {
      setData((prev) => {
        if (input.id) {
          return {
            ...prev,
            clients: prev.clients.map((c) =>
              c.id === input.id ? { ...c, ...input, id: c.id } : c,
            ),
          };
        }
        const created: Client = {
          ...input,
          id: generateId('cli'),
          createdAt: getLocalDateString(),
        };
        return {
          ...prev,
          clients: [created, ...prev.clients],
        };
      });
      pushToast(input.id ? 'Cliente actualizado.' : 'Cliente agregado.');
    },
    [pushToast],
  );

  const toggleStylistActive = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      stylists: prev.stylists.map((s) =>
        s.id === id ? { ...s, active: !s.active } : s,
      ),
    }));
  }, []);

  const handleResetDemo = useCallback(() => {
    const fresh = resetSalonData();
    setData(fresh);
    pushToast('Datos de demostración restaurados.', 'info');
  }, [pushToast]);

  return (
    <SalonContext.Provider
      value={{
        data,
        toasts,
        dismissToast,
        pushToast,
        createAppointment,
        updateAppointmentStatus,
        updateAppointment,
        upsertService,
        toggleServiceActive,
        upsertClient,
        toggleStylistActive,
        handleResetDemo,
      }}
    >
      {children}
    </SalonContext.Provider>
  );
};

export function useSalon(): SalonContextValue {
  const ctx = useContext(SalonContext);
  if (!ctx) {
    throw new Error('useSalon debe usarse dentro de SalonProvider');
  }
  return ctx;
}
