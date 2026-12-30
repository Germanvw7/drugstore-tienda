const STOCK_CHANGED = "drugstore:stock-changed";

/** Avisa al panel que el stock cambió, para refrescar las alertas ya. */
export function notifyStockChanged() {
  window.dispatchEvent(new Event(STOCK_CHANGED));
}

export function onStockChanged(callback: () => void): () => void {
  window.addEventListener(STOCK_CHANGED, callback);
  return () => window.removeEventListener(STOCK_CHANGED, callback);
}
