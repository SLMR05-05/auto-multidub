'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useFavoriteStore } from '@/stores/favoriteStore';

export default function AuthHydrator() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const status = useAuthStore((s) => s.status);
  const hydrateFavorites = useFavoriteStore((s) => s.hydrate);
  useEffect(() => {
    if (status === 'idle') void hydrate();
  }, [status, hydrate]);
  useEffect(() => {
    void hydrateFavorites();
  }, [status, hydrateFavorites]);
  return null;
}