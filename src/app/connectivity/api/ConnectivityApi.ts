/** Стан мережі браузера: `navigator.onLine` і події `online`/`offline`. */
export class ConnectivityApi {
  isOnline(): boolean {
    return navigator.onLine;
  }

  subscribe(onChange: (online: boolean) => void): () => void {
    const notifyOnline = (): void => onChange(true);
    const notifyOffline = (): void => onChange(false);
    window.addEventListener("online", notifyOnline);
    window.addEventListener("offline", notifyOffline);
    return (): void => {
      window.removeEventListener("online", notifyOnline);
      window.removeEventListener("offline", notifyOffline);
    };
  }
}
