export type StoreId = "octubre" | "brown";

/**
 * Los dos locales. El id queda guardado en stock, ventas, pedidos y encargos:
 * se puede cambiar la dirección, pero no el id.
 */
export const stores: { id: StoreId; address: string }[] = [
  { id: "octubre", address: "12 de Octubre y Reconquista" },
  { id: "brown", address: "Almirante Brown y Don Bosco" },
];

export function isStoreId(value: unknown): value is StoreId {
  return stores.some((s) => s.id === value);
}

export function storeAddress(id: StoreId): string {
  return stores.find((s) => s.id === id)!.address;
}
