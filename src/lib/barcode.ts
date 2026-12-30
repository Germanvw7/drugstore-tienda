/** Códigos de productos: EAN-8, UPC, EAN-13 y el de caja. Null si no lo es. */
export function normalizeBarcode(value: unknown): string | null {
  if (typeof value !== "string" || !/^(\d{8}|\d{12,14})$/.test(value)) {
    return null;
  }
  // El de 12 es el mismo de 13 sin el cero: según el lector, llega de una u
  // otra forma.
  return value.length === 12 ? `0${value}` : value;
}

/** Los que manda el panel. Undefined si no mandó, null si alguno no sirve. */
export function parseBarcodes(value: unknown): string[] | undefined | null {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 50) return null;
  const codes = value.map(normalizeBarcode);
  return codes.every((c) => c !== null) ? [...new Set(codes)] : null;
}
