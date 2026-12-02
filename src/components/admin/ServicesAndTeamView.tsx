import React, { useState } from 'react';
import { Clock, Edit3, Plus, Star } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import {
  CATEGORY_META,
  formatCurrency,
  formatDuration,
} from '../../domain/formatters';
import { validateServiceForm } from '../../domain/validators';
import type { Service, ServiceCategory } from '../../types/salon';
import { Modal } from '../ui/Modal';

export const ServicesAndTeamView: React.FC = () => {
  const { data, upsertService, toggleServiceActive, toggleStylistActive } =
    useSalon();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('corte');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [price, setPrice] = useState(18000);
  const [errors, setErrors] = useState<{
    name?: string;
    durationMinutes?: string;
    price?: string;
  }>({});

  const openCreateModal = () => {
    setEditingService(null);
    setName('');
    setDescription('');
    setCategory('corte');
    setDurationMinutes(45);
    setPrice(18000);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (srv: Service) => {
    setEditingService(srv);
    setName(srv.name);
    setDescription(srv.description);
    setCategory(srv.category);
    setDurationMinutes(srv.durationMinutes);
    setPrice(srv.price);
    setErrors({});
    setModalOpen(true);
  };

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    const formErrors = validateServiceForm({ name, durationMinutes, price });
    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) return;

    upsertService({
      id: editingService?.id,
      name: name.trim(),
      description: description.trim() || 'Servicio personalizado en salón.',
      category,
      durationMinutes: Number(durationMinutes),
      price: Number(price),
      active: editingService?.active ?? true,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-8">
      {/* Services Catalog */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              Catálogo de servicios
            </h2>
            <p className="text-xs text-stone-500">
              Los cambios se reflejan automáticamente en el portal público de reservas.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 self-start rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 sm:self-center"
          >
            <Plus className="h-4 w-4" />
            Nuevo servicio
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.services.map((srv) => {
            const meta = CATEGORY_META[srv.category];
            return (
              <div
                key={srv.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition ${
                  srv.active ? 'border-stone-200' : 'border-stone-200 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(srv)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                        aria-label={`Editar ${srv.name}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleServiceActive(srv.id)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                          srv.active
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {srv.active ? 'Activo' : 'Pausado'}
                      </button>
                    </div>
                  </div>
                  <h3 className="mt-2.5 font-bold text-stone-900">{srv.name}</h3>
                  <p className="mt-1 text-xs text-stone-500">{srv.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                  <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(srv.durationMinutes)}
                  </span>
                  <span className="text-base font-extrabold text-stone-900">
                    {formatCurrency(srv.price)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Team Section */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-stone-900">
            Equipo de profesionales
          </h2>
          <p className="text-xs text-stone-500">
            Horarios laborales, pausas de almuerzo y disponibilidad online.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {data.stylists.map((stylist) => {
            const initials = stylist.name
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2);
            return (
              <div
                key={stylist.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm ${
                  stylist.active ? 'border-stone-200' : 'border-stone-200 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold text-white ${stylist.avatarColor}`}
                    >
                      {initials}
                    </div>
                    <div>
                      <h3 className="font-bold text-stone-900">
                        {stylist.name}
                      </h3>
                      <p className="text-xs text-stone-500">{stylist.role}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleStylistActive(stylist.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      stylist.active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {stylist.active ? 'Disponible' : 'Licencia'}
                  </button>
                </div>

                <p className="mt-3 text-xs text-stone-500">{stylist.bio}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {stylist.specialties.map((cat) => (
                    <span
                      key={cat}
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${CATEGORY_META[cat].badgeClass}`}
                    >
                      {CATEGORY_META[cat].label}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs text-stone-500">
                  <span>
                    Jornada: {stylist.workStart} - {stylist.workEnd}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {stylist.rating.toFixed(1)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingService ? 'Editar servicio' : 'Crear servicio'}
      >
        <form onSubmit={handleSaveService} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Nombre *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name}</p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                <option value="corte">Corte & Estilo</option>
                <option value="barba">Barbería</option>
                <option value="color">Coloración</option>
                <option value="tratamiento">Tratamientos</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Duración (min)
              </label>
              <input
                type="number"
                min={15}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
              {errors.durationMinutes && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.durationMinutes}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Precio (ARS)
              </label>
              <input
                type="number"
                min={1000}
                step={500}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
              {errors.price && (
                <p className="mt-1 text-xs text-rose-600">{errors.price}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Descripción
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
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
              className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
            >
              Guardar servicio
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
