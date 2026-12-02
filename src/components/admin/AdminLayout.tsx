import React, { useState } from 'react';
import {
  CalendarRange,
  LayoutDashboard,
  LogOut,
  Plus,
  RotateCcw,
  Scissors,
  Users,
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import type { Appointment } from '../../types/salon';
import { AgendaView } from './AgendaView';
import { AppointmentDetailModal } from './AppointmentDetailModal';
import { ClientsView } from './ClientsView';
import { DashboardOverview } from './DashboardOverview';
import { NewAppointmentModal } from './NewAppointmentModal';
import { ServicesAndTeamView } from './ServicesAndTeamView';

type AdminTab = 'overview' | 'agenda' | 'clients' | 'services';

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Resumen & Métricas', icon: LayoutDashboard },
  { id: 'agenda', label: 'Agenda de Turnos', icon: CalendarRange },
  { id: 'clients', label: 'Clientes (CRM)', icon: Users },
  { id: 'services', label: 'Servicios y Equipo', icon: Scissors },
];

interface AdminLayoutProps {
  onLogout: () => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ onLogout }) => {
  const { handleResetDemo } = useSalon();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="rounded-2xl border border-stone-200 bg-white p-3 shadow-sm lg:sticky lg:top-24">
            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700"
            >
              <Plus className="h-4 w-4" />
              Nuevo turno
            </button>

            <nav className="flex gap-1 overflow-x-auto lg:flex-col">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      active
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-3 flex flex-wrap gap-1 border-t border-stone-100 pt-3 lg:mt-4 lg:flex-col">
              <button
                type="button"
                onClick={handleResetDemo}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-stone-500 hover:bg-stone-100 hover:text-stone-800 lg:w-full lg:justify-start"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar datos demo
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 lg:w-full lg:justify-start"
              >
                <LogOut className="h-3.5 w-3.5" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </aside>

        {/* Main Panel */}
        <main className="min-w-0 flex-1">
          {activeTab === 'overview' && (
            <DashboardOverview
              onSelectAppointment={setSelectedAppointment}
              onGoToAgenda={() => setActiveTab('agenda')}
            />
          )}
          {activeTab === 'agenda' && (
            <AgendaView onSelectAppointment={setSelectedAppointment} />
          )}
          {activeTab === 'clients' && <ClientsView />}
          {activeTab === 'services' && <ServicesAndTeamView />}
        </main>
      </div>

      <NewAppointmentModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
      />

      <AppointmentDetailModal
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
      />
    </div>
  );
};
