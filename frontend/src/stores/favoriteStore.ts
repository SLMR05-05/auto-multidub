import { create } from 'zustand';
import * as auth from '@/services/auth';
import { useAuthStore } from '@/stores/authStore';

interface FavoriteState {
  favorites: number[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  toggleFavorite: (poiId: number) => void;
  isFavorite: (poiId: number) => boolean;
}

export const useFavoriteStore = create<FavoriteState>((set, get) => ({
  favorites: [],
  hydrated: false,

  hydrate: async () => {
    const user = useAuthStore.getState().user;
    if (!user) {
      try {
        const raw = localStorage.getItem('seminar.favorites');
        set({ favorites: raw ? JSON.parse(raw) : [], hydrated: true });
      } catch {
        set({ favorites: [], hydrated: true });
      }
      return;
    }
    try {
      const items = await auth.getFavorites();
      set({ favorites: items.map((i) => i.poiId), hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },

  toggleFavorite: (poiId: number) => {
    const current = get().favorites;
    const next = current.includes(poiId)
      ? current.filter((id) => id !== poiId)
      : [...current, poiId];
    set({ favorites: next });
    try { localStorage.setItem('seminar.favorites', JSON.stringify(next)); } catch { /* ignore */ }

    const user = useAuthStore.getState().user;
    if (user) {
      const promise = current.includes(poiId)
        ? auth.removeFavorite(poiId)
        : auth.addFavorite(poiId);
      void promise.catch(() => {
        // rollback on failure
        set({ favorites: current });
        try { localStorage.setItem('seminar.favorites', JSON.stringify(current)); } catch { /* ignore */ }
      });
    }
  },

  isFavorite: (poiId: number) => {
    return get().favorites.includes(poiId);
  },
}));