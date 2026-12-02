const ADMIN_SESSION_KEY = 'atelier_turnos_admin_auth_v1';
const DEFAULT_DEMO_PASSWORD = 'atelier2026';

export function getConfiguredAdminPassword(): string {
  const envPass = import.meta.env.VITE_ADMIN_PASSWORD;
  if (typeof envPass === 'string' && envPass.trim().length > 0) {
    return envPass.trim();
  }
  return DEFAULT_DEMO_PASSWORD;
}

export function isUsingDefaultDemoPassword(): boolean {
  const envPass = import.meta.env.VITE_ADMIN_PASSWORD;
  return !(typeof envPass === 'string' && envPass.trim().length > 0);
}

export function verifyAdminPassword(
  inputPassword: string,
  expectedPassword: string = getConfiguredAdminPassword(),
): boolean {
  return inputPassword.trim() === expectedPassword;
}

export function isAdminSessionActive(): boolean {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function persistAdminSession(active: boolean): void {
  try {
    if (active) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } else {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}
