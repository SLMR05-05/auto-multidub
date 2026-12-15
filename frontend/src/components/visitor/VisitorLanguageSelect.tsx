'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useLanguageStore } from '@/stores/languageStore';

export default function VisitorLanguageSelect() {
  const t = useVisitorTranslation();
  const { languages, currentLang, setLanguage } = useLanguageStore();

  return (
    <select
      aria-label={t('Đổi ngôn ngữ')}
      className="max-w-24 text-slate-900 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-800"
      value={currentLang}
      onChange={(event) => setLanguage(event.target.value)}
    >
      {languages.filter((item) => item.isActive).map((item) => (
        <option key={item.code} value={item.code} lang={item.code}>{item.nativeName}</option>
      ))}
    </select>
  );
}
