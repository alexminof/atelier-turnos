import type { SalonDataSnapshot } from '../types/salon';
import { createSeedData, SCHEMA_VERSION } from './seed';

const STORAGE_KEY = 'atelier_turnos_saas_v1';

export function loadSalonData(): SalonDataSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedData();
      saveSalonData(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as SalonDataSnapshot;
    if (
      !parsed ||
      parsed.version !== SCHEMA_VERSION ||
      !Array.isArray(parsed.services) ||
      !Array.isArray(parsed.stylists) ||
      !Array.isArray(parsed.clients) ||
      !Array.isArray(parsed.appointments)
    ) {
      const seeded = createSeedData();
      saveSalonData(seeded);
      return seeded;
    }
    return parsed;
  } catch {
    return createSeedData();
  }
}

export function saveSalonData(data: SalonDataSnapshot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function resetSalonData(): SalonDataSnapshot {
  const seeded = createSeedData();
  saveSalonData(seeded);
  return seeded;
}
