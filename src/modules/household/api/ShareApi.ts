/** Браузерні Web Share API і буфер обміну. */
export class ShareApi {
  canShare(): boolean {
    return "share" in navigator;
  }

  /** Відхиляється з `AbortError`, якщо користувач закрив меню. */
  share(text: string): Promise<void> {
    return navigator.share({ text });
  }

  /** `async`, щоб відсутній `navigator.clipboard` (не HTTPS) теж став відхиленим промісом. */
  async copyText(text: string): Promise<void> {
    await navigator.clipboard.writeText(text);
  }
}
