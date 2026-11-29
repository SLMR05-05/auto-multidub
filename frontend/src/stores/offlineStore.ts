import { create } from 'zustand';
import { unzipSync, strFromU8 } from 'fflate';
import * as offlineDb from '@/lib/offlineDb';

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_ORIGIN ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');

export interface OfflinePackage {
  id: number;
  code: string;
  name: string;
  languageCode: string;
  dataVersion: number;
  sizeBytes: number;
  checksumSha256: string | null;
  poiCount: number;
  downloadUrl: string;
}

export interface DownloadedPackage {
  id: number;
  code: string;
  languageCode: string;
  dataVersion: number;
  sizeBytes: number;
  downloadedAt: string;
  files: string[];
}

interface OfflineState {
  packages: OfflinePackage[];
  downloaded: Record<number, DownloadedPackage>;
  loading: boolean;
  downloading: Record<number, number>;
  load: () => Promise<void>;
  download: (pkg: OfflinePackage) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

async function sha256Blob(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const useOfflineStore = create<OfflineState>((set, get) => ({
  packages: [],
  downloaded: {},
  loading: false,
  downloading: {},

  load: async () => {
    set({ loading: true });
    try {
      const res = await fetch(`${API_ORIGIN}/api/v1/app/sync`, { cache: 'no-store' });
      const data = await res.json();
      const pkgs: OfflinePackage[] = (data.offlinePackages ?? []).map((p: any) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        languageCode: p.languageCode,
        dataVersion: p.dataVersion,
        sizeBytes: p.sizeBytes,
        checksumSha256: p.checksumSha256,
        poiCount: p.poiCount,
        downloadUrl: p.downloadUrl.startsWith('http') ? p.downloadUrl : `${API_ORIGIN}${p.downloadUrl}`,
      }));
      // Load downloaded metadata from IndexedDB
      const all = await offlineDb.getAllPackages();
      const downloaded: Record<number, DownloadedPackage> = {};
      for (const d of all) downloaded[d.id] = d as DownloadedPackage;
      set({ packages: pkgs, downloaded });
    } catch {
      set({ packages: [] });
    } finally {
      set({ loading: false });
    }
  },

  download: async (pkg: OfflinePackage) => {
    set((s) => ({ downloading: { ...s.downloading, [pkg.id]: 0 } }));
    try {
      const response = await fetch(pkg.downloadUrl, { credentials: 'omit' });
      if (!response.ok || !response.body) throw new Error('Download failed');
      const contentLength = Number(response.headers.get('Content-Length') ?? pkg.sizeBytes);
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.length;
          const progress = contentLength > 0 ? Math.min(100, Math.round((received / contentLength) * 100)) : 0;
          set((s) => ({ downloading: { ...s.downloading, [pkg.id]: progress } }));
        }
      }
      const blob = new Blob(chunks as any);
      if (pkg.checksumSha256) {
        const hash = await sha256Blob(blob);
        if (hash.toLowerCase() !== pkg.checksumSha256.toLowerCase()) {
          throw new Error('Checksum mismatch');
        }
      }

      const zipBuffer = new Uint8Array(await blob.arrayBuffer());
      const unzipped = unzipSync(zipBuffer);
      const cache = await caches.open(`offline-pkg-${pkg.id}`);
      const existingKeys = await cache.keys();
      await Promise.all(existingKeys.map((k) => cache.delete(k)));
      const fileList: string[] = [];
      for (const [name, data] of Object.entries(unzipped)) {
        if (name.endsWith('/')) continue;
        const entryBlob = new Blob([data as any]);
        const url = new URL(`./${name}`, self.location?.origin ?? API_ORIGIN).href;
        await cache.put(url, new Response(entryBlob));
        await offlineDb.putFile(pkg.id, name, entryBlob);
        fileList.push(name);
        if (name.toLowerCase().endsWith('manifest.json') || name.toLowerCase().endsWith('index.json')) {
          try { localStorage.setItem(`seminar.offline.manifest.${pkg.id}`, strFromU8(data as any)); } catch { /* ignore */ }
        }
      }

      const downloaded: DownloadedPackage = {
        id: pkg.id,
        code: pkg.code,
        languageCode: pkg.languageCode,
        dataVersion: pkg.dataVersion,
        sizeBytes: pkg.sizeBytes,
        downloadedAt: new Date().toISOString(),
        files: fileList,
      };
      await offlineDb.putPackage(downloaded);
      const next = { ...get().downloaded, [pkg.id]: downloaded };
      set({ downloaded: next });
    } finally {
      set((s) => {
        const { [pkg.id]: _, ...rest } = s.downloading;
        return { downloading: rest };
      });
    }
  },

  remove: async (id: number) => {
    try { await caches.delete(`offline-pkg-${id}`); } catch { /* ignore */ }
    await offlineDb.deletePackage(id);
    const next = { ...get().downloaded };
    delete next[id];
    set({ downloaded: next });
  },
}));