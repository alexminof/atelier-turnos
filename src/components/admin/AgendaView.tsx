import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Search,
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import {
  addDaysToDateString,
  formatMinutesToTime,
  getLocalDateString,
  parseTimeToMinutes,
} from '../../domain/availability';
import {
  formatCurrency,
  formatDateReadable,
  formatDuration,
  STATUS_META,
} from '../../domain/formatters';
import type { Appointment, AppointmentStatus } from '../../types/salon';
import { StatusBadge } from '../ui/StatusBadge';

interface AgendaViewProps {
  onSelectAppointment: (apt: Appointment) => void;
}

const GRID_START_HOUR = 9;
const GRID_END_HOUR = 20;
const SLOT_HEIGHT_PX = 36; // 30 minutes = 36px (72px per hour)

export const AgendaView: React.FC<AgendaViewProps> = ({
  onSelectAppointment,
}) => {
  const { data } = useSalon();
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'all'>(
    'all',
  );
  const [stylistFilter, setStylistFilter] = useState<string>('all');

  const timeRows = useMemo(() => {
    const rows: string[] = [];
    for (let h = GRID_START_HOUR; h < GRID_END_HOUR; h += 1) {
      rows.push(`${String(h).padStart(2, '0')}:00`);
      rows.push(`${String(h).padStart(2, '0')}:30`);
    }
    return rows;
  }, []);

  const gridAppointmentsByStylist = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const s of data.stylists) map.set(s.id, []);
    for (const apt of data.appointments) {
      if (apt.date === selectedDate && apt.status !== 'cancelado') {
        const list = map.get(apt.stylistId);
        if (list) list.push(apt);
      }
    }
    return map;
  }, [data.appointments, data.stylists, selectedDate]);

  const filteredTableAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.appointments
      .filter((apt) => {
        if (statusFilter !== 'all' && apt.status !== statusFilter) return false;
        if (stylistFilter !== 'all' && apt.stylistId !== stylistFilter)
          return false;
        if (q) {
          const matches =
            apt.clientName.toLowerCase().includes(q) ||
            apt.code.toLowerCase().includes(q) ||
            apt.clientPhone.includes(q);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [data.appointments, searchQuery, statusFilter, stylistFilter]);

  const getServiceName = (id: string) =>
    data.services.find((s) => s.id === id)?.name ?? 'Servicio';
  const getStylistName = (id: string) =>
    data.stylists.find((s) => s.id === id)?.name ?? 'Estilista';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'grid'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grilla diaria
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'table'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Todos los turnos
            </button>
          </div>

          {viewMode === 'grid' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setSelectedDate((d) => addDaysToDateString(d, -1))
                }
                className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-50"
                aria-label="Día anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800">
                <CalendarDays className="h-3.5 w-3.5 text-amber-600" />
                <span>{formatDateReadable(selectedDate)}</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent text-xs text-stone-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setSelectedDate((d) => addDaysToDateString(d, 1))
                }
                className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-50"
                aria-label="Día siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              {selectedDate !== getLocalDateString() && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(getLocalDateString())}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                >
                  Ir a hoy
                </button>
              )}
            </div>
          )}
        </div>

        {viewMode === 'table' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar cliente o código..."
                className="rounded-xl border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-3 text-xs focus:border-amber-600 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as AppointmentStatus | 'all')
              }
              className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700"
            >
              <option value="all">Todos los estados</option>
              {(Object.keys(STATUS_META) as AppointmentStatus[]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_META[st].label}
                </option>
              ))}
            </select>

            <select
              value={stylistFilter}
              onChange={(e) => setStylistFilter(e.target.value)}
              className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700"
            >
              <option value="all">Todos los estilistas</option>
              {data.stylists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {viewMode === 'grid' ? (
        /* Stylist Daily Timeline Grid */
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="min-w-[740px]">
            {/* Header row */}
            <div className="grid grid-cols-[72px_repeat(3,minmax(0,1fr))] border-b border-stone-200 bg-stone-50">
              <div className="p-3 text-center text-[11px] font-bold uppercase tracking-wider text-stone-400">
                Hora
              </div>
              {data.stylists.map((stylist) => (
                <div
                  key={stylist.id}
                  className="flex items-center gap-2.5 border-l border-stone-200 px-4 py-3"
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ${stylist.avatarColor}`}
                  >
                    {stylist.name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-stone-900">
                      {stylist.name}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {stylist.workStart} – {stylist.workEnd}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Body */}
            <div className="relative grid grid-cols-[72px_repeat(3,minmax(0,1fr))]">
              {/* Time labels */}
              <div>
                {timeRows.map((t) => (
                  <div
                    key={t}
                    style={{ height: `${SLOT_HEIGHT_PX}px` }}
                    className="flex items-start justify-center border-b border-stone-100 pt-1 text-[11px] font-medium text-stone-400"
                  >
                    {t.endsWith(':00') ? t : ''}
                  </div>
                ))}
              </div>

              {/* Stylist columns */}
              {data.stylists.map((stylist) => {
                const appts = gridAppointmentsByStylist.get(stylist.id) ?? [];
                const breakTopPx =
                  stylist.breakStart && stylist.breakEnd
                    ? ((parseTimeToMinutes(stylist.breakStart) -
                        GRID_START_HOUR * 60) /
                        30) *
                      SLOT_HEIGHT_PX
                    : null;
                const breakHeightPx =
                  stylist.breakStart && stylist.breakEnd
                    ? ((parseTimeToMinutes(stylist.breakEnd) -
                        parseTimeToMinutes(stylist.breakStart)) /
                        30) *
                      SLOT_HEIGHT_PX
                    : 0;

                return (
                  <div
                    key={stylist.id}
                    className="relative border-l border-stone-200"
                  >
                    {timeRows.map((t) => (
                      <div
                        key={t}
                        style={{ height: `${SLOT_HEIGHT_PX}px` }}
                        className={`border-b ${
                          t.endsWith(':30')
                            ? 'border-stone-100'
                            : 'border-stone-100/60'
                        }`}
                      />
                    ))}

                    {breakTopPx !== null && breakHeightPx > 0 && (
                      <div
                        style={{
                          top: `${breakTopPx}px`,
                          height: `${breakHeightPx}px`,
                        }}
                        className="pointer-events-none absolute inset-x-1 flex items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-100/70 text-[11px] font-medium text-stone-400"
                      >
                        Almuerzo ({stylist.breakStart} - {stylist.breakEnd})
                      </div>
                    )}

                    {appts.map((apt) => {
                      const startMin = parseTimeToMinutes(apt.startTime);
                      const topPx =
                        ((startMin - GRID_START_HOUR * 60) / 30) *
                        SLOT_HEIGHT_PX;
                      const heightPx = Math.max(
                        34,
                        (apt.durationMinutes / 30) * SLOT_HEIGHT_PX - 4,
                      );
                      const endTime = formatMinutesToTime(
                        startMin + apt.durationMinutes,
                      );
                      const meta = STATUS_META[apt.status];

                      return (
                        <button
                          key={apt.id}
                          type="button"
                          onClick={() => onSelectAppointment(apt)}
                          style={{
                            top: `${topPx + 2}px`,
                            height: `${heightPx}px`,
                          }}
                          className={`absolute inset-x-1.5 overflow-hidden rounded-xl border px-2.5 py-1.5 text-left shadow-sm transition hover:ring-2 hover:ring-amber-500/40 ${meta.badgeClass}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-xs font-bold">
                              {apt.clientName}
                            </span>
                            <span className="shrink-0 text-[10px] font-semibold opacity-80">
                              {apt.startTime}-{endTime}
                            </span>
                          </div>
                          <p className="truncate text-[11px] opacity-85">
                            {getServiceName(apt.serviceId)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Filterable Table View */
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Fecha y Hora</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Servicio</th>
                <th className="px-4 py-3">Profesional</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Precio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredTableAppointments.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-stone-400"
                  >
                    No hay turnos que coincidan con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredTableAppointments.map((apt) => (
                  <tr
                    key={apt.id}
                    onClick={() => onSelectAppointment(apt)}
                    className="cursor-pointer transition hover:bg-amber-50/40"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-stone-700">
                      {apt.code}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-semibold text-stone-900">
                        {formatDateReadable(apt.date)}
                      </span>{' '}
                      <span className="text-stone-500">{apt.startTime} hs</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-900">
                        {apt.clientName}
                      </p>
                      <p className="text-xs text-stone-400">{apt.clientPhone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-stone-800">
                        {getServiceName(apt.serviceId)}
                      </p>
                      <p className="text-xs text-stone-400">
                        {formatDuration(apt.durationMinutes)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-stone-700">
                      {getStylistName(apt.stylistId)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={apt.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-stone-900">
                      {formatCurrency(apt.price)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
