import { create } from 'zustand';
import * as auth from '@/services/auth';

interface AuthState {
  user: auth.AuthResponse | null;
  status: 'idle' | 'loading' | 'authenticated' | 'anonymous';
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  loginWithApple: (idToken: string) => Promise<void>;
  loginWithFacebook: (accessToken: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

let hydratePromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  status: 'idle',

  hydrate: async () => {
    if (get().status === 'authenticated') return;
    if (hydratePromise) return hydratePromise;
    if (!auth.hasSessionHint()) {
      set({ user: null, status: 'anonymous' });
      return;
    }
    hydratePromise = (async () => {
      set({ status: 'loading' });
      try {
        await auth.refresh();
        const profile = await auth.getProfile();
        set({
          user: { token: auth.getAccessToken() ?? '', tokenType: 'Bearer', userId: profile.id, email: profile.email, fullName: profile.fullName, role: profile.role },
          status: 'authenticated',
        });
      } catch {
        auth.setAccessToken(null);
        auth.clearSessionHint();
        set({ user: null, status: 'anonymous' });
      } finally {
        hydratePromise = null;
      }
    })();
    return hydratePromise;
  },

  login: async (email, password) => {
    const result = await auth.login(email, password);
    const profile = await auth.getProfile();
    set({ user: { ...result, fullName: profile.fullName }, status: 'authenticated' });
  },

  register: async (email, password, fullName) => {
    const result = await auth.register(email, password, fullName);
    const profile = await auth.getProfile();
    set({ user: { ...result, fullName: profile.fullName }, status: 'authenticated' });
  },

  loginWithGoogle: async (idToken) => {
    const result = await auth.loginWithGoogle(idToken);
    const profile = await auth.getProfile();
    set({ user: { ...result, fullName: profile.fullName }, status: 'authenticated' });
  },

  loginWithApple: async (idToken) => {
    const result = await auth.loginWithApple(idToken);
    const profile = await auth.getProfile();
    set({ user: { ...result, fullName: profile.fullName }, status: 'authenticated' });
  },

  loginWithFacebook: async (accessToken) => {
    const result = await auth.loginWithFacebook(accessToken);
    const profile = await auth.getProfile();
    set({ user: { ...result, fullName: profile.fullName }, status: 'authenticated' });
  },

  logout: async () => {
    await auth.logout().catch(() => undefined);
    auth.setAccessToken(null);
    set({ user: null, status: 'anonymous' });
  },

  deleteAccount: async () => {
    await auth.deleteAccount();
    set({ user: null, status: 'anonymous' });
  },
}));