import { beforeEach, describe, expect, it } from 'vitest';
import {
  isAdminSessionActive,
  persistAdminSession,
  verifyAdminPassword,
} from '../auth';

describe('admin auth domain logic', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('verifies admin password with trimmed input and rejects wrong values', () => {
    expect(verifyAdminPassword('atelier2026', 'atelier2026')).toBe(true);
    expect(verifyAdminPassword('  atelier2026  ', 'atelier2026')).toBe(true);
    expect(verifyAdminPassword('wrong-pass', 'atelier2026')).toBe(false);
    expect(verifyAdminPassword('', 'atelier2026')).toBe(false);
  });

  it('persists and clears admin session in sessionStorage', () => {
    expect(isAdminSessionActive()).toBe(false);
    persistAdminSession(true);
    expect(isAdminSessionActive()).toBe(true);
    persistAdminSession(false);
    expect(isAdminSessionActive()).toBe(false);
  });
});
