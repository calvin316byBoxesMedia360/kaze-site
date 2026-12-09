// Almacenamiento de proyectos de WrapStudio en IndexedDB.
// Antes se guardaban en localStorage con enlaces "blob:" que el navegador
// invalida al cerrar la página, así que los proyectos volvían vacíos.
// Aquí cada imagen se convierte a data URL antes de guardar, y se usa
// IndexedDB porque localStorage se llena con ~5 MB.

const DB_NAME = 'wrapstudio'
const STORE = 'projects'
const LEGACY_KEY = 'wrapstudio_projects'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(db => new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    t.oncomplete = () => { db.close(); resolve(req.result) }
    t.onerror = () => { db.close(); reject(t.error) }
    t.onabort = () => { db.close(); reject(t.error) }
  }))
}

/** Convierte un enlace blob: en data URL para que sobreviva al recargar. */
export async function persistUrl(url: string | undefined): Promise<string | undefined> {
  if (!url || !url.startsWith('blob:')) return url
  const blob = await fetch(url).then(r => r.blob())
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function listProjects<P extends { created_at: string }>(): Promise<P[]> {
  await migrateLegacy()
  const all = await tx<P[]>('readonly', s => s.getAll() as IDBRequest<P[]>)
  return all.sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function putProject<P extends { id: string }>(project: P): Promise<unknown> {
  return tx('readwrite', s => s.put(project))
}

export function deleteProject(id: string): Promise<unknown> {
  return tx('readwrite', s => s.delete(id))
}

// Mueve los proyectos viejos de localStorage a IndexedDB una sola vez.
async function migrateLegacy() {
  let raw: string | null = null
  try { raw = localStorage.getItem(LEGACY_KEY) } catch { return }
  if (!raw) return
  try {
    const old = JSON.parse(raw)
    if (Array.isArray(old)) {
      for (const p of old) if (p && p.id) await putProject(p)
    }
    localStorage.removeItem(LEGACY_KEY)
  } catch (err) {
    console.warn('No se pudieron migrar los proyectos antiguos', err)
  }
}
