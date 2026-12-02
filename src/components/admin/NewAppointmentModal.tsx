import React, { useMemo, useState } from 'react';
import { useSalon } from '../../context/SalonContext';
import { getAvailableSlots, getLocalDateString } from '../../domain/availability';
import { formatCurrency, formatDuration } from '../../domain/formatters';
import { validateBookingForm } from '../../domain/validators';
import { Modal } from '../ui/Modal';

interface NewAppointmentModalProps {
  open: boolean;
  defaultDate?: string;
  onClose: () => void;
}

export const NewAppointmentModal: React.FC<NewAppointmentModalProps> = ({
  open,
  defaultDate,
  onClose,
}) => {
  const { data, createAppointment, pushToast } = useSalon();
  const activeServices = data.services.filter((s) => s.active);
  const activeStylists = data.stylists.filter((s) => s.active);

  const [serviceId, setServiceId] = useState(activeServices[0]?.id ?? '');
  const [stylistId, setStylistId] = useState(activeStylists[0]?.id ?? '');
  const [date, setDate] = useState(defaultDate ?? getLocalDateString());
  const [startTime, setStartTime] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<{ clientName?: string; clientPhone?: string }>({});

  const selectedService = activeServices.find((s) => s.id === serviceId);

  const slots = useMemo(() => {
    if (!selectedService || !stylistId) return [];
    return getAvailableSlots({
      date,
      stylistId,
      durationMinutes: selectedService.durationMinutes,
      stylists: data.stylists,
      appointments: data.appointments,
      stepMinutes: 30,
    });
  }, [selectedService, stylistId, date, data.stylists, data.appointments]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formErrors = validateBookingForm({ clientName, clientPhone });
    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) return;

    if (!startTime) {
      pushToast('Selecciona un horario disponible.', 'error');
      return;
    }

    const res = createAppointment({
      clientName,
      clientPhone,
      serviceId,
      stylistId,
      date,
      startTime,
      notes,
      source: 'recepcion',
      status: 'confirmado',
    });

    if (!res.ok) {
      pushToast(res.error, 'error');
      return;
    }

    pushToast(`Turno ${res.appointment.code} agendado para ${clientName}.`);
    setClientName('');
    setClientPhone('');
    setNotes('');
    setStartTime('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nuevo turno manual (Recepción)"
      subtitle="Agenda rápida con validación automática de disponibilidad."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Cliente *
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Nombre completo"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
            {errors.clientName && (
              <p className="mt-1 text-xs text-rose-600">{errors.clientName}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Teléfono / WhatsApp *
            </label>
            <input
              type="tel"
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              placeholder="11 5555 4444"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
            {errors.clientPhone && (
              <p className="mt-1 text-xs text-rose-600">{errors.clientPhone}</p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Servicio
            </label>
            <select
              value={serviceId}
              onChange={(e) => {
                setServiceId(e.target.value);
                setStartTime('');
              }}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            >
              {activeServices.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({formatDuration(s.durationMinutes)} · {formatCurrency(s.price)})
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
              onChange={(e) => {
                setStylistId(e.target.value);
                setStartTime('');
              }}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            >
              {activeStylists.map((s) => (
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
              Fecha
            </label>
            <input
              type="date"
              value={date}
              min={getLocalDateString()}
              onChange={(e) => {
                setDate(e.target.value);
                setStartTime('');
              }}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Horario disponible ({slots.length})
            </label>
            <select
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            >
              <option value="">Seleccionar hora...</option>
              {slots.map((slot) => (
                <option key={slot.time} value={slot.time}>
                  {slot.time} hs
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700">
            Notas internas
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Opcional: detalle de corte, alergias, etc."
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="rounded-xl bg-stone-900 px-5 py-2 text-sm font-semibold text-white hover:bg-stone-800"
          >
            Agendar turno
          </button>
        </div>
      </form>
    </Modal>
  );
};
