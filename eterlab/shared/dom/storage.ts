// localStorage puede no existir o lanzar (modo privado, cuota llena, storage bloqueado).
// Sin persistencia la app tiene que seguir funcionando igual.

export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`[storage] no se pudo guardar "${key}"`, err);
  }
}
