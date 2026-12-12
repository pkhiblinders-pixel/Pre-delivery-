import { BhaajeCapturedRecord } from '../types';

export const DB_NAME = 'bhaaje_field_survey_db';
export const DB_VERSION = 1;

export const STORES = {
  PHOTOS: 'bhaaje_captured_photos_v1',
  METADATA: 'bhaaje_inspection_metadata_v1',
  CONFIG: 'bhaaje_stamp_config_v1',
  LAST_GEO: 'bhaaje_last_geo_v1',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

export function getDB(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // 1. Captured Photos Store
        if (!db.objectStoreNames.contains(STORES.PHOTOS)) {
          const photoStore = db.createObjectStore(STORES.PHOTOS, { keyPath: 'id' });
          photoStore.createIndex('timestamp', 'timestamp', { unique: false });
          photoStore.createIndex('jobTitle', 'jobTitle', { unique: false });
          photoStore.createIndex('unitNo', 'unitNo', { unique: false });
          photoStore.createIndex('pdiSeverity', 'pdiSeverity', { unique: false });
        }

        // 2. Inspection Metadata Store
        if (!db.objectStoreNames.contains(STORES.METADATA)) {
          const metaStore = db.createObjectStore(STORES.METADATA, { keyPath: 'jobId' });
          metaStore.createIndex('projectName', 'projectName', { unique: false });
        }

        // 3. Stamp & Watermark Config Store
        if (!db.objectStoreNames.contains(STORES.CONFIG)) {
          db.createObjectStore(STORES.CONFIG, { keyPath: 'key' });
        }

        // 4. Last Known Geo & Geocoded Address Cache Store
        if (!db.objectStoreNames.contains(STORES.LAST_GEO)) {
          db.createObjectStore(STORES.LAST_GEO, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return dbPromise;
}

// -------------------------------------------------------------
// Photo Store Operations
// -------------------------------------------------------------

export async function getAllPhotosFromDB(): Promise<BhaajeCapturedRecord[]> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.PHOTOS, 'readonly');
    const store = tx.objectStore(STORES.PHOTOS);
    const request = store.getAll();

    request.onsuccess = () => {
      // Sort newest first
      const results = (request.result as BhaajeCapturedRecord[]).sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      resolve(results);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function savePhotoToDB(record: BhaajeCapturedRecord): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.PHOTOS, STORES.METADATA, STORES.LAST_GEO], 'readwrite');
    
    // Save photo
    const photoStore = tx.objectStore(STORES.PHOTOS);
    photoStore.put(record);

    // Update metadata job record
    const metaStore = tx.objectStore(STORES.METADATA);
    metaStore.put({
      jobId: record.jobId,
      projectName: record.projectName,
      jobTitle: record.jobTitle,
      unitNo: record.unitNo,
      floor: record.floor,
      space: record.space,
      activityType: record.activityType,
      inspector: record.inspector,
      lastUpdated: record.timestamp,
    });

    // Update last geo
    const geoStore = tx.objectStore(STORES.LAST_GEO);
    geoStore.put({
      id: 'current_position',
      geo: record.geo,
      address: record.address,
      timestamp: record.timestamp,
    });

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function updatePhotoNotesInDB(id: string, notes: string): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.PHOTOS, 'readwrite');
    const store = tx.objectStore(STORES.PHOTOS);
    const getReq = store.get(id);

    getReq.onsuccess = () => {
      const data = getReq.result as BhaajeCapturedRecord;
      if (data) {
        data.notes = notes;
        store.put(data);
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePhotoFromDB(id: string): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.PHOTOS, 'readwrite');
    const store = tx.objectStore(STORES.PHOTOS);
    store.delete(id);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// -------------------------------------------------------------
// Config Store Operations
// -------------------------------------------------------------

export async function saveConfigToDB(key: string, value: unknown): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CONFIG, 'readwrite');
    const store = tx.objectStore(STORES.CONFIG);
    store.put({ key, value, updatedAt: new Date().toISOString() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getConfigFromDB<T = unknown>(key: string): Promise<T | null> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.CONFIG, 'readonly');
    const store = tx.objectStore(STORES.CONFIG);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result ? (req.result.value as T) : null);
    req.onerror = () => reject(req.error);
  });
}

// -------------------------------------------------------------
// Backup & Restore Engine
// -------------------------------------------------------------

export async function exportEntireDatabaseJSON(): Promise<string> {
  const db = await getDB();
  const photos = await getAllPhotosFromDB();

  const metadata = await new Promise<unknown[]>((resolve, reject) => {
    const tx = db.transaction(STORES.METADATA, 'readonly');
    const req = tx.objectStore(STORES.METADATA).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  const config = await new Promise<unknown[]>((resolve, reject) => {
    const tx = db.transaction(STORES.CONFIG, 'readonly');
    const req = tx.objectStore(STORES.CONFIG).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  const exportPayload = {
    database: DB_NAME,
    version: DB_VERSION,
    exportedAt: new Date().toISOString(),
    engine: 'IndexedDB',
    stores: {
      photos,
      metadata,
      config,
    },
  };

  return JSON.stringify(exportPayload, null, 2);
}

export async function importDatabaseJSON(jsonStr: string): Promise<number> {
  const parsed = JSON.parse(jsonStr);
  if (!parsed || !parsed.stores || !Array.isArray(parsed.stores.photos)) {
    throw new Error('Invalid Bhaaje Survey DB backup file format.');
  }

  const db = await getDB();
  const photosToImport = parsed.stores.photos as BhaajeCapturedRecord[];

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.PHOTOS, STORES.METADATA, STORES.CONFIG], 'readwrite');
    const photoStore = tx.objectStore(STORES.PHOTOS);
    const metaStore = tx.objectStore(STORES.METADATA);
    const configStore = tx.objectStore(STORES.CONFIG);

    for (const p of photosToImport) {
      photoStore.put(p);
    }

    if (Array.isArray(parsed.stores.metadata)) {
      for (const m of parsed.stores.metadata) {
        metaStore.put(m);
      }
    }

    if (Array.isArray(parsed.stores.config)) {
      for (const c of parsed.stores.config) {
        configStore.put(c);
      }
    }

    tx.oncomplete = () => resolve(photosToImport.length);
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveLastGeoToDB(geo: {
  latitude: number;
  longitude: number;
  altitude: number;
  accuracy: number;
  timestamp: number;
}): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.LAST_GEO, 'readwrite');
    const store = tx.objectStore(STORES.LAST_GEO);
    store.put({ id: 'latest_surveyor_geo', ...geo, savedAt: new Date().toISOString() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLastGeoFromDB(): Promise<{
  latitude: number;
  longitude: number;
  altitude: number;
  accuracy: number;
  timestamp: number;
} | null> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.LAST_GEO, 'readonly');
    const store = tx.objectStore(STORES.LAST_GEO);
    const req = store.get('latest_surveyor_geo');
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function clearEntireDatabase(): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.PHOTOS, STORES.METADATA, STORES.CONFIG, STORES.LAST_GEO], 'readwrite');
    tx.objectStore(STORES.PHOTOS).clear();
    tx.objectStore(STORES.METADATA).clear();
    tx.objectStore(STORES.CONFIG).clear();
    tx.objectStore(STORES.LAST_GEO).clear();

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getStorageStats(): Promise<{
  photoCount: number;
  usageBytes: number;
  quotaBytes: number;
}> {
  const photos = await getAllPhotosFromDB();
  let usage = 0;
  let quota = 0;

  if (navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      usage = est.usage || 0;
      quota = est.quota || 0;
    } catch {
      // Estimate not available
    }
  }

  return {
    photoCount: photos.length,
    usageBytes: usage,
    quotaBytes: quota,
  };
}
