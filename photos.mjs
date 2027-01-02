const DB_NAME = "elsewhere-local-media";
const DB_VERSION = 1;
const STORE_NAME = "journal-photos";
const MAX_SOURCE_BYTES = 12 * 1024 * 1024;

function database() {
  if (!globalThis.indexedDB) return Promise.reject(new Error("Photo storage is not available in this browser."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Could not open local photo storage."));
  });
}

async function transaction(mode, action) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const request = action(tx.objectStore(STORE_NAME));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Could not update local photo storage."));
    tx.oncomplete = () => db.close();
    tx.onerror = () => { db.close(); reject(new Error("Could not update local photo storage.")); };
  });
}

async function compressImage(file) {
  if (!file || !file.type?.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > MAX_SOURCE_BYTES) throw new Error("Choose an image smaller than 12 MB.");
  if (!globalThis.createImageBitmap) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("This image could not be prepared for local storage.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("This image could not be compressed.")), "image/jpeg", 0.82));
}

export async function saveJournalPhoto(file) {
  const blob = await compressImage(file);
  const id = `photo_${crypto.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
  await transaction("readwrite", (store) => store.put(blob, id));
  return id;
}

export async function getJournalPhoto(id) {
  if (!id) return null;
  return transaction("readonly", (store) => store.get(id));
}

export async function deleteJournalPhoto(id) {
  if (!id) return;
  await transaction("readwrite", (store) => store.delete(id));
}

export async function clearJournalPhotos() {
  await transaction("readwrite", (store) => store.clear());
}
