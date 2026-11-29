import { openDB, type IDBPDatabase } from 'idb';

const DB_NAME = 'auto-multidub-offline';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

function db() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('packages')) db.createObjectStore('packages', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
      },
    });
  }
  return dbPromise;
}

export async function getAllPackages() {
  const d = await db();
  return d.getAll('packages');
}

export async function putPackage(pkg: any) {
  const d = await db();
  await d.put('packages', pkg);
}

export async function deletePackage(id: number) {
  const d = await db();
  await d.delete('packages', id);
  // delete files with prefix
  const tx = d.transaction('files', 'readwrite');
  const store = tx.objectStore('files');
  const keys = await store.getAllKeys();
  for (const key of keys) {
    if (String(key).startsWith(`${id}/`)) await store.delete(key);
  }
  await tx.done;
}

export async function putFile(pkgId: number, name: string, blob: Blob) {
  const d = await db();
  await d.put('files', blob, `${pkgId}/${name}`);
}

export async function getFile(pkgId: number, name: string) {
  const d = await db();
  return d.get('files', `${pkgId}/${name}`);
}
