"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { StoreId } from "@/data/stores";
import { useHydrated } from "@/lib/use-hydrated";
import { OrderItem } from "@/types";

/** Lo que alcanza para listar un pedido y volver a pedirlo. */
export type SavedOrder = {
  id: string;
  createdAt: string;
  storeId: StoreId;
  total: number;
  items: Pick<OrderItem, "productId" | "name" | "quantity">[];
};

export type Customer = {
  name: string;
  phone: string;
  email: string;
  address: string; // calle y altura
  floor: string;
  between: string;
  reference: string;
  zone: string; // barrio
};

const MAX_ORDERS = 30;
const NO_CUSTOMER: Customer = {
  name: "",
  phone: "",
  email: "",
  address: "",
  floor: "",
  between: "",
  reference: "",
  zone: "",
};
const NO_ORDERS: SavedOrder[] = [];

/** La dirección en una línea, como la lee quien arma o lleva el pedido. */
export function fullAddress(c: Customer): string {
  return [
    [c.address, c.floor]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(", "),
    c.between.trim() && `Entre ${c.between.trim()}`,
    c.reference.trim(),
  ]
    .filter(Boolean)
    .join(". ");
}

type MyOrdersState = {
  orders: SavedOrder[];
  customer: Customer;
  remember: (order: SavedOrder, customer: Customer) => void;
  forget: () => void;
};

// Queda en el teléfono del cliente: no hace falta crear una cuenta.
const useMyOrdersStore = create<MyOrdersState>()(
  persist(
    (set) => ({
      orders: NO_ORDERS,
      customer: NO_CUSTOMER,
      remember: (order, customer) =>
        set((state) => ({
          orders: [order, ...state.orders].slice(0, MAX_ORDERS),
          customer: {
            ...customer,
            // Si esta vez retiró, se conserva la dirección de antes.
            address: customer.address || state.customer.address,
          },
        })),
      forget: () => set({ orders: NO_ORDERS, customer: NO_CUSTOMER }),
    }),
    { name: "drugstore-pedidos" }
  )
);

/** Pedidos y datos guardados en este teléfono, del más nuevo al más viejo. */
export function useMyOrders() {
  const hydrated = useHydrated();
  const state = useMyOrdersStore();
  return {
    ...state,
    orders: hydrated ? state.orders : NO_ORDERS,
    // Lo guardado antes puede no tener todos los campos.
    customer: hydrated ? { ...NO_CUSTOMER, ...state.customer } : NO_CUSTOMER,
    hydrated,
  };
}
