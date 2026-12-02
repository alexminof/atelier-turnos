import React, { useMemo, useState } from 'react';
import { Mail, Phone, Plus, Search, UserCheck } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { isNonBlockingStatus } from '../../domain/availability';
import { formatCurrency, formatDateReadable } from '../../domain/formatters';
import { Modal } from '../ui/Modal';

export const ClientsView: React.FC = () => {
  const { data, upsertClient, pushToast } = useSalon();
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  const enrichedClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.clients
      .map((client) => {
        const appts = data.appointments.filter(
          (a) => a.clientId === client.id && !isNonBlockingStatus(a.status),
        );
        const totalSpent = appts.reduce((sum, a) => sum + a.price, 0);
        const sortedDates = [...appts].sort((a, b) =>
          a.date < b.date ? 1 : -1,
        );
        const lastVisit = sortedDates[0]?.date ?? null;

        return {
          ...client,
          visitCount: appts.length,
          totalSpent,
          lastVisit,
        };
      })
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          (c.email?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.totalSpent - a.totalSpent);
  }, [data.clients, data.appointments, query]);

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || phone.replace(/\D/g, '').length < 8) {
      pushToast('Ingresa nombre y teléfono válidos.', 'error');
      return;
    }
    upsertClient({ name: name.trim(), phone: phone.trim(), email: email.trim() || undefined, notes: notes.trim() || undefined });
    setName('');
    setPhone('');
    setEmail('');
    setNotes('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar cliente por nombre, teléfono o email..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm focus:border-amber-600 focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          Agregar cliente
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
            <tr>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Contacto</th>
              <th className="px-4 py-3">Notas / Preferencias</th>
              <th className="px-4 py-3 text-center">Turnos</th>
              <th className="px-4 py-3">Última visita</th>
              <th className="px-4 py-3 text-right">Total acumulado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {enrichedClients.map((c) => (
              <tr key={c.id} className="hover:bg-stone-50/70">
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">
                      <UserCheck className="h-4 w-4" />
                    </div>
                    <span className="font-semibold text-stone-900">
                      {c.name}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs text-stone-600 space-y-0.5">
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-stone-400" />
                    {c.phone}
                  </p>
                  {c.email && (
                    <p className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-stone-400" />
                      {c.email}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3.5 text-xs text-stone-500 max-w-xs">
                  {c.notes || '—'}
                </td>
                <td className="px-4 py-3.5 text-center font-bold text-stone-800">
                  {c.visitCount}
                </td>
                <td className="px-4 py-3.5 text-xs text-stone-600">
                  {c.lastVisit ? formatDateReadable(c.lastVisit) : 'Sin visitas'}
                </td>
                <td className="px-4 py-3.5 text-right font-bold text-stone-900">
                  {formatCurrency(c.totalSpent)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nuevo cliente"
        subtitle="Registra un cliente en la base del salón."
      >
        <form onSubmit={handleCreateClient} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Nombre completo *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Teléfono *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Notas de preferencia
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
            >
              Guardar cliente
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
