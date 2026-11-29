const API_ORIGIN = (process.env.NEXT_PUBLIC_API_ORIGIN ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');

export async function transcribeAudio(file: File, languageCode = 'vi') {
  const form = new FormData();
  form.append('file', file);
  form.append('languageCode', languageCode);
  const res = await fetch(`${API_ORIGIN}/api/v1/app/assistant/transcribe`, { method: 'POST', body: form });
  if (!res.ok) throw new Error('Transcribe failed');
  const data = await res.json();
  return data.text as string;
}