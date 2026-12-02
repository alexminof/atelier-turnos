import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Search,
  Sparkles,
  Star,
  User,
  XCircle,
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import {
  addDaysToDateString,
  getAvailableSlots,
  getLocalDateString,
  pickBestStylistForSlot,
} from '../../domain/availability';
import {
  CATEGORY_META,
  formatCurrency,
  formatDateReadable,
  formatDuration,
} from '../../domain/formatters';
import { validateBookingForm } from '../../domain/validators';
import type { Appointment, ServiceCategory } from '../../types/salon';
import { StatusBadge } from '../ui/StatusBadge';

type Step = 1 | 2 | 3 | 4;

const STEP_LABELS: { step: Step; title: string }[] = [
  { step: 1, title: 'Servicio' },
  { step: 2, title: 'Profesional' },
  { step: 3, title: 'Fecha y Hora' },
  { step: 4, title: 'Tus Datos' },
];

export const BookingPortal: React.FC = () => {
  const { data, createAppointment, updateAppointmentStatus, pushToast } =
    useSalon();

  const [portalTab, setPortalTab] = useState<'reservar' | 'mis-turnos'>(
    'reservar',
  );
  const [step, setStep] = useState<Step>(1);
  const [categoryFilter, setCategoryFilter] = useState<ServiceCategory | 'all'>(
    'all',
  );

  // Booking state
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedStylistId, setSelectedStylistId] = useState<string>('any');
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getLocalDateString(),
  );
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<{
    clientName?: string;
    clientPhone?: string;
    clientEmail?: string;
  }>({});
  const [confirmedBooking, setConfirmedBooking] = useState<Appointment | null>(
    null,
  );

  // Lookup state ("Mis Turnos")
  const [lookupQuery, setLookupQuery] = useState('');

  const activeServices = useMemo(
    () => data.services.filter((s) => s.active),
    [data.services],
  );

  const filteredServices = useMemo(
    () =>
      categoryFilter === 'all'
        ? activeServices
        : activeServices.filter((s) => s.category === categoryFilter),
    [activeServices, categoryFilter],
  );

  const activeStylists = useMemo(
    () => data.stylists.filter((s) => s.active),
    [data.stylists],
  );

  const selectedService = useMemo(
    () => activeServices.find((s) => s.id === selectedServiceId) ?? null,
    [activeServices, selectedServiceId],
  );

  const upcomingDates = useMemo(() => {
    const today = getLocalDateString();
    return Array.from({ length: 14 }, (_, idx) => addDaysToDateString(today, idx));
  }, []);

  const availableSlots = useMemo(() => {
    if (!selectedService) return [];
    return getAvailableSlots({
      date: selectedDate,
      stylistId: selectedStylistId,
      durationMinutes: selectedService.durationMinutes,
      stylists: data.stylists,
      appointments: data.appointments,
      stepMinutes: 30,
    });
  }, [
    selectedService,
    selectedDate,
    selectedStylistId,
    data.stylists,
    data.appointments,
  ]);

  const selectedSlotObj = useMemo(
    () => availableSlots.find((s) => s.time === selectedTime) ?? null,
    [availableSlots, selectedTime],
  );

  const handleSelectService = (id: string) => {
    setSelectedServiceId(id);
    setSelectedTime('');
    setStep(2);
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedTime) return;

    const errors = validateBookingForm({
      clientName,
      clientPhone,
      clientEmail,
    });
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    let finalStylistId = selectedStylistId;
    if (selectedStylistId === 'any') {
      const picked = pickBestStylistForSlot({
        availableStylistIds: selectedSlotObj?.availableStylistIds ?? [],
        stylists: data.stylists,
        appointments: data.appointments,
        date: selectedDate,
        serviceCategory: selectedService.category,
      });
      if (!picked) {
        pushToast('No hay profesionales disponibles para ese horario.', 'error');
        return;
      }
      finalStylistId = picked;
    }

    const result = createAppointment({
      clientName,
      clientPhone,
      clientEmail,
      stylistId: finalStylistId,
      serviceId: selectedService.id,
      date: selectedDate,
      startTime: selectedTime,
      notes,
      source: 'web',
    });

    if (!result.ok) {
      pushToast(result.error, 'error');
      setSelectedTime('');
      setStep(3);
      return;
    }

    setConfirmedBooking(result.appointment);
    pushToast(`Reserva ${result.appointment.code} confirmada con éxito.`);
  };

  const resetWizard = () => {
    setConfirmedBooking(null);
    setStep(1);
    setSelectedServiceId('');
    setSelectedStylistId('any');
    setSelectedDate(getLocalDateString());
    setSelectedTime('');
    setClientName('');
    setClientPhone('');
    setClientEmail('');
    setNotes('');
    setFormErrors({});
  };

  const lookupResults = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (q.length < 3) return [];
    const digits = q.replace(/\D/g, '');
    return data.appointments
      .filter((a) => {
        if (a.code.toLowerCase().includes(q)) return true;
        if (digits.length >= 4 && a.clientPhone.replace(/\D/g, '').includes(digits))
          return true;
        return a.clientName.toLowerCase().includes(q);
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [data.appointments, lookupQuery]);

  const getServiceName = (id: string) =>
    data.services.find((s) => s.id === id)?.name ?? 'Servicio';
  const getStylistName = (id: string) =>
    data.stylists.find((s) => s.id === id)?.name ?? 'Estilista';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <div className="mb-8 flex flex-col justify-between gap-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
            <Sparkles className="h-3.5 w-3.5" />
            Reserva online en menos de 1 minuto
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
            Atelier Studio — Peluquería & Barbería
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4 text-amber-600" />
              Palermo Soho, Buenos Aires
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4 text-amber-600" />
              Lun a Sáb · 09:00 a 20:00
            </span>
          </p>
        </div>

        <div className="flex rounded-xl bg-stone-100 p-1 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setPortalTab('reservar')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
              portalTab === 'reservar'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Reservar turno
          </button>
          <button
            type="button"
            onClick={() => setPortalTab('mis-turnos')}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
              portalTab === 'mis-turnos'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Mis turnos
          </button>
        </div>
      </div>

      {portalTab === 'mis-turnos' ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold text-stone-900">
            Consultar o cancelar tu reserva
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Busca por código (ej. <span className="font-mono font-semibold">AT-1044</span>),
            teléfono o nombre.
          </p>

          <div className="relative mt-4 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Ej: AT-1044 o 1145019822..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2.5 pl-10 pr-4 text-sm focus:border-amber-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-600/20"
            />
          </div>

          <div className="mt-6 space-y-3">
            {lookupQuery.trim().length < 3 ? (
              <p className="text-sm text-stone-400">
                Escribe al menos 3 caracteres para buscar tus turnos.
              </p>
            ) : lookupResults.length === 0 ? (
              <p className="text-sm text-stone-500">
                No encontramos turnos que coincidan con "{lookupQuery}".
              </p>
            ) : (
              lookupResults.map((apt) => {
                const canCancel =
                  apt.status === 'pendiente' || apt.status === 'confirmado';
                return (
                  <div
                    key={apt.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-xs font-bold text-stone-800">
                          {apt.code}
                        </span>
                        <StatusBadge status={apt.status} />
                        <span className="text-xs text-stone-400">
                          {formatDateReadable(apt.date)} · {apt.startTime} hs
                        </span>
                      </div>
                      <p className="mt-1.5 font-semibold text-stone-900">
                        {getServiceName(apt.serviceId)}
                      </p>
                      <p className="text-sm text-stone-500">
                        Profesional: {getStylistName(apt.stylistId)} · Cliente:{' '}
                        {apt.clientName} · {formatCurrency(apt.price)}
                      </p>
                    </div>
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => updateAppointmentStatus(apt.id, 'cancelado')}
                        className="inline-flex items-center gap-1.5 self-start rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 sm:self-center"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancelar turno
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : confirmedBooking ? (
        /* Booking Confirmation Screen */
        <div className="mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <Check className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-stone-900">
            ¡Turno reservado!
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Guarda tu código de reserva para consultarlo o modificarlo cuando quieras.
          </p>

          <div className="mt-6 rounded-2xl border border-stone-200 bg-stone-50 p-5 text-left space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-stone-500">Código</span>
              <span className="font-mono font-bold text-stone-900">
                {confirmedBooking.code}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Servicio</span>
              <span className="font-semibold text-stone-900">
                {getServiceName(confirmedBooking.serviceId)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Profesional</span>
              <span className="font-semibold text-stone-900">
                {getStylistName(confirmedBooking.stylistId)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Fecha y hora</span>
              <span className="font-semibold text-stone-900">
                {formatDateReadable(confirmedBooking.date)} ·{' '}
                {confirmedBooking.startTime} hs
              </span>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2.5">
              <span className="text-stone-500">Total estimado</span>
              <span className="text-base font-bold text-amber-700">
                {formatCurrency(confirmedBooking.price)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setLookupQuery(confirmedBooking.code);
                setPortalTab('mis-turnos');
              }}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Ver en Mis Turnos
            </button>
            <button
              type="button"
              onClick={resetWizard}
              className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
            >
              Hacer otra reserva
            </button>
          </div>
        </div>
      ) : (
        /* 4-Step Wizard + Sticky Summary */
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {/* Stepper */}
            <nav aria-label="Pasos de reserva" className="grid grid-cols-4 gap-2">
              {STEP_LABELS.map((item) => {
                const isActive = step === item.step;
                const isDone = step > item.step;
                const canClick =
                  item.step === 1 ||
                  (item.step === 2 && Boolean(selectedService)) ||
                  (item.step === 3 && Boolean(selectedService)) ||
                  (item.step === 4 && Boolean(selectedService && selectedTime));

                return (
                  <button
                    key={item.step}
                    type="button"
                    disabled={!canClick}
                    onClick={() => canClick && setStep(item.step)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      isActive
                        ? 'border-amber-600 bg-amber-50/70 text-stone-900 shadow-sm'
                        : isDone
                          ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                          : 'border-stone-200 bg-white text-stone-400'
                    } ${canClick ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'}`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isActive
                          ? 'bg-amber-600 text-white'
                          : isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : item.step}
                    </span>
                    <span className="hidden text-xs font-semibold sm:inline">
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Step 1: Service */}
            {step === 1 && (
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      1. Elige un servicio
                    </h2>
                    <p className="text-sm text-stone-500">
                      Calculamos los horarios disponibles según la duración real.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'corte', 'barba', 'color', 'tratamiento'] as const).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            categoryFilter === cat
                              ? 'bg-stone-900 text-white'
                              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                          }`}
                        >
                          {cat === 'all' ? 'Todos' : CATEGORY_META[cat].label}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {filteredServices.map((service) => {
                    const selected = service.id === selectedServiceId;
                    const catMeta = CATEGORY_META[service.category];
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => handleSelectService(service.id)}
                        className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all hover:border-amber-500 ${
                          selected
                            ? 'border-amber-600 bg-amber-50/40 ring-2 ring-amber-600/20'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        <div>
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${catMeta.badgeClass}`}
                          >
                            {catMeta.label}
                          </span>
                          <h3 className="mt-2 font-bold text-stone-900">
                            {service.name}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-stone-500">
                            {service.description}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDuration(service.durationMinutes)}
                          </span>
                          <span className="text-sm font-extrabold text-stone-900">
                            {formatCurrency(service.price)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 2: Stylist */}
            {step === 2 && (
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      2. Elige tu profesional
                    </h2>
                    <p className="text-sm text-stone-500">
                      Puedes elegir un estilista o asignaremos quien tenga mayor
                      disponibilidad.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-900"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Volver
                  </button>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStylistId('any');
                      setSelectedTime('');
                      setStep(3);
                    }}
                    className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition hover:border-amber-500 ${
                      selectedStylistId === 'any'
                        ? 'border-amber-600 bg-amber-50/40 ring-2 ring-amber-600/20'
                        : 'border-stone-200'
                    }`}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-stone-900">
                        Cualquier profesional
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-500">
                        Muestra todos los horarios libres y prioriza especialistas en
                        tu servicio.
                      </p>
                    </div>
                  </button>

                  {activeStylists.map((stylist) => {
                    const selected = selectedStylistId === stylist.id;
                    const initials = stylist.name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2);
                    return (
                      <button
                        key={stylist.id}
                        type="button"
                        onClick={() => {
                          setSelectedStylistId(stylist.id);
                          setSelectedTime('');
                          setStep(3);
                        }}
                        className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition hover:border-amber-500 ${
                          selected
                            ? 'border-amber-600 bg-amber-50/40 ring-2 ring-amber-600/20'
                            : 'border-stone-200'
                        }`}
                      >
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white ${stylist.avatarColor}`}
                        >
                          {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate font-bold text-stone-900">
                              {stylist.name}
                            </h3>
                            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                              {stylist.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-stone-500">
                            {stylist.role}
                          </p>
                          <p className="mt-1 text-xs text-stone-400 line-clamp-2">
                            {stylist.bio}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 3: Date & Slot */}
            {step === 3 && (
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      3. Selecciona fecha y horario
                    </h2>
                    <p className="text-sm text-stone-500">
                      Horarios calculados sin superposiciones ni pausas de almuerzo.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-900"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Volver
                  </button>
                </div>

                {/* Horizontal Date Selector */}
                <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
                  {upcomingDates.map((dateStr) => {
                    const isSelected = dateStr === selectedDate;
                    const [y, m, d] = dateStr.split('-').map(Number);
                    const dateObj = new Date(y, m - 1, d);
                    const dayShort = new Intl.DateTimeFormat('es-ES', {
                      weekday: 'short',
                    }).format(dateObj);
                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => {
                          setSelectedDate(dateStr);
                          setSelectedTime('');
                        }}
                        className={`flex min-w-[74px] flex-col items-center rounded-2xl border px-3 py-2.5 transition ${
                          isSelected
                            ? 'border-stone-900 bg-stone-900 text-white'
                            : 'border-stone-200 bg-white text-stone-700 hover:border-amber-500'
                        }`}
                      >
                        <span className="text-[11px] uppercase opacity-75">
                          {dayShort}
                        </span>
                        <span className="mt-0.5 text-lg font-bold">{d}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Slots grid */}
                <div className="mt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                    Horarios disponibles ({availableSlots.length})
                  </h3>

                  {availableSlots.length === 0 ? (
                    <div className="mt-3 rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center text-sm text-stone-500">
                      No quedan horarios disponibles para esta fecha con la selección
                      actual. Prueba otro día o selecciona "Cualquier profesional".
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                      {availableSlots.map((slot) => {
                        const isSelected = slot.time === selectedTime;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            onClick={() => {
                              setSelectedTime(slot.time);
                              setStep(4);
                            }}
                            className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                              isSelected
                                ? 'border-amber-600 bg-amber-600 text-white shadow-sm'
                                : 'border-stone-200 bg-white text-stone-800 hover:border-amber-500 hover:bg-amber-50'
                            }`}
                          >
                            {slot.time}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 4: Client Form */}
            {step === 4 && (
              <form
                onSubmit={handleConfirmBooking}
                className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-4"
                noValidate
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-stone-900">
                      4. Completa tus datos
                    </h2>
                    <p className="text-sm text-stone-500">
                      Confirmación inmediata sin necesidad de crear contraseña.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-900"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Volver
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="clientName"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      Nombre y apellido *
                    </label>
                    <input
                      id="clientName"
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Ej: Valentina López"
                      className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                    />
                    {formErrors.clientName && (
                      <p className="mt-1 text-xs text-rose-600">
                        {formErrors.clientName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="clientPhone"
                      className="block text-xs font-semibold text-stone-700"
                    >
                      WhatsApp / Teléfono *
                    </label>
                    <input
                      id="clientPhone"
                      type="tel"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="Ej: 11 5432 8910"
                      className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                    />
                    {formErrors.clientPhone && (
                      <p className="mt-1 text-xs text-rose-600">
                        {formErrors.clientPhone}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="clientEmail"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Correo electrónico (opcional)
                  </label>
                  <input
                    id="clientEmail"
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="tu@email.com"
                    className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                  {formErrors.clientEmail && (
                    <p className="mt-1 text-xs text-rose-600">
                      {formErrors.clientEmail}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="clientNotes"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Comentarios para tu estilista (opcional)
                  </label>
                  <textarea
                    id="clientNotes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej: Tengo el cabello ondulado, busco algo fácil de peinar..."
                    className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700"
                  >
                    Confirmar reserva
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Live Summary Sidebar */}
          <aside className="h-fit rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-400">
              Resumen de tu turno
            </h3>

            {!selectedService ? (
              <p className="mt-4 text-sm text-stone-500">
                Selecciona un servicio para ver el detalle y calcular horarios
                disponibles.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl bg-stone-50 p-4">
                  <p className="text-xs font-semibold text-amber-700">
                    {CATEGORY_META[selectedService.category].label}
                  </p>
                  <p className="mt-0.5 font-bold text-stone-900">
                    {selectedService.name}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-stone-500">
                    <span>{formatDuration(selectedService.durationMinutes)}</span>
                    <span className="font-bold text-stone-900">
                      {formatCurrency(selectedService.price)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center gap-2.5 text-stone-600">
                    <User className="h-4 w-4 text-stone-400" />
                    <span>
                      {selectedStylistId === 'any'
                        ? 'Cualquier profesional disponible'
                        : getStylistName(selectedStylistId)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-stone-600">
                    <Calendar className="h-4 w-4 text-stone-400" />
                    <span>
                      {selectedTime
                        ? `${formatDateReadable(selectedDate)} a las ${selectedTime} hs`
                        : `${formatDateReadable(selectedDate)} · horario por elegir`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-stone-100 pt-4">
                  <span className="text-sm font-medium text-stone-500">
                    Total a abonar en local
                  </span>
                  <span className="text-xl font-extrabold text-stone-900">
                    {formatCurrency(selectedService.price)}
                  </span>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
