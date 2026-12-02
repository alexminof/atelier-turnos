import React, { useEffect, useState } from 'react';
import { useSalon } from '../../context/SalonContext';
import {
  formatCurrency,
  formatDateReadable,
  formatDuration,
  STATUS_META,
} from '../../domain/formatters';
import type { Appointment, AppointmentStatus } from '../../types/salon';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';

interface AppointmentDetailModalProps {
  appointment: Appointment | null;
  onClose: () => void;
}

const ALL_STATUSES: AppointmentStatus[] = [
  'pendiente',
  'confirmado',
  'en_atencion',
  'completado',
  'no_asistio',
  'cancelado',
];

export const AppointmentDetailModal: React.FC<AppointmentDetailModalProps> = ({
  appointment,
  onClose,
}) => {
  const { data, updateAppointment, pushToast } = useSalon();
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [stylistId, setStylistId] = useState('');
  const [status, setStatus] = useState<AppointmentStatus>('pendiente');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!appointment) return;
    setDate(appointment.date);
    setStartTime(appointment.startTime);
    setStylistId(appointment.stylistId);
    setStatus(appointment.status);
    setNotes(appointment.notes ?? '');
  }, [appointment]);

  if (!appointment) return null;

  const service = data.services.find((s) => s.id === appointment.serviceId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateAppointment(appointment.id, {
      date,
      startTime,
      stylistId,
      status,
      notes,
    });
    if (!res.ok) {
      pushToast(res.error ?? 'No se pudo actualizar el turno.', 'error');
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={Boolean(appointment)}
      onClose={onClose}
      title={`Turno ${appointment.code}`}
      subtitle={`${appointment.clientName} · ${appointment.clientPhone}`}
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-stone-50 p-4">
          <div>
            <p className="text-sm font-bold text-stone-900">
              {service?.name ?? 'Servicio'}
            </p>
            <p className="text-xs text-stone-500">
              {formatDuration(appointment.durationMinutes)} ·{' '}
              {formatCurrency(appointment.price)} · Origen:{' '}
              {appointment.source === 'web' ? 'Reserva Web' : 'Recepción'}
            </p>
          </div>
          <StatusBadge status={appointment.status} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Estado
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AppointmentStatus)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            >
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Profesional
            </label>
            <select
              value={stylistId}
              onChange={(e) => setStylistId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            >
              {data.stylists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Fecha ({formatDateReadable(date)})
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Hora inicio
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700">
            Notas
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Cerrar
          </button>
          <button
            type="submit"
            className="rounded-xl bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
          >
            Guardar cambios
          </button>
        </div>
      </form>
    </Modal>
  );
};
