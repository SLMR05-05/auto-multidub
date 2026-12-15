'use client';
import { useEffect } from 'react';
import { useFavoriteStore } from '@/stores/favoriteStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useLanguageStore } from '@/stores/languageStore';
export default function AuthHydrator() {
 const hydrateFavorites=useFavoriteStore(s=>s.hydrate);
 useEffect(()=>{void useSettingsStore.persist.rehydrate();void useLanguageStore.getState().loadLanguages();void hydrateFavorites();},[hydrateFavorites]);
 return null;
}