import { requestCms } from './cms';
import { apiUrl } from './api';

export interface TranslationImportResult {
  imported: number;
  skipped: number;
  errors: { line: number; message: string }[];
}

export async function exportTranslationsCsv() {
  const session = (await import('./cms')).readCmsSession();
  const res = await fetch(apiUrl('/api/v1/admin/translations/export.csv'), {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
  });
  if (!res.ok) throw new Error('Xuất CSV thất bại');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'translations.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importTranslationsCsv(file: File) {
  const session = (await import('./cms')).readCmsSession();
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(apiUrl('/api/v1/admin/translations/import'), {
    method: 'POST',
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(typeof body?.message === 'string' ? body.message : 'Import thất bại');
  }
  return (await res.json()) as TranslationImportResult;
}


export async function exportTranslationsXlsx() {
  const session = (await import('./cms')).readCmsSession();
  const res = await fetch(apiUrl('/api/v1/admin/translations/export.xlsx'), {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
  });
  if (!res.ok) throw new Error('Xuất Excel thất bại');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'translations.xlsx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importTranslationsXlsx(file: File) {
  const session = (await import('./cms')).readCmsSession();
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(apiUrl('/api/v1/admin/translations/import.xlsx'), {
    method: 'POST',
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(typeof body?.message === 'string' ? body.message : 'Import Excel thất bại');
  }
  return (await res.json()) as TranslationImportResult;
}

export function downloadTemplate() {
  const csv = 'poi_code,language,name,description,tts_script\n';
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'translations-template.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}