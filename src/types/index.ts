import { StoreId } from "@/data/stores";

export type Category = {
  slug: string;
  name: string;
  emoji: string;
  /** Fondo claro detrás del dibujo mientras el producto no tenga foto. */
  tint: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string; // Category["slug"]
  description: string;
  unit: string; // "unidad", "kg", "pack x6", etc.
  image?: string; // dirección de la foto; sin foto se muestra el dibujo de la categoría
  retailPrice: number;
  wholesalePrice?: number;
  wholesaleMinQty?: number;
  featured: boolean;
  onSale: boolean;
  originalPrice?: number; // precio "antes de la oferta", para mostrar el descuento
  active: boolean;
  soldOutAt: StoreId[]; // locales donde se agotó; "sin contar" no es agotado
  createdAt: string;
  updatedAt: string;
};

export type StockSection = "mercaderia" | "descartables";

/** Datos internos del panel: no se mandan a la tienda pública. */
export type AdminProduct = Product & {
  section: StockSection;
  alertName?: string; // en plural, para el aviso: "cajas de pizza"
};

/** Un producto con sus cantidades en un local. */
export type StoreProduct = AdminProduct & {
  stock: number | null; // null = sin contar
  minStock: number | null; // null = sin alerta
};

export type StockMovementType =
  | "ingreso"
  | "conteo"
  | "venta"
  | "venta_anulada"
  | "pedido"
  | "pedido_cancelado"
  | "encargo";

export type StockMovement = {
  id: number;
  productId: string;
  storeId: StoreId;
  createdAt: string;
  type: StockMovementType;
  delta: number;
  stockAfter: number;
  note?: string;
  refId?: string; // id de la venta, el pedido o el encargo
};

export type StockAlert = {
  productId: string;
  storeId: StoreId;
  message: string;
  stock: number;
  section: StockSection;
};

export type SaleItem = {
  productId: string;
  name: string;
  section: StockSection;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  pricingMode: "retail" | "wholesale";
};

export type Sale = {
  id: string;
  storeId: StoreId;
  createdAt: string;
  items: SaleItem[];
  total: number;
  voidedAt?: string;
};

export type DayTotals = Record<StockSection, number> & {
  total: number;
  count: number;
};

export type ProductInput = {
  name: string;
  category: string;
  description: string;
  unit: string;
  retailPrice: number;
  wholesalePrice?: number;
  wholesaleMinQty?: number;
  featured: boolean;
  onSale: boolean;
  originalPrice?: number;
  active: boolean;
};

export type CartItem = {
  productId: string;
  name: string;
  slug: string;
  unit: string;
  unitPriceRetail: number;
  unitPriceWholesale?: number;
  wholesaleMinQty?: number;
  quantity: number;
};

export type DeliveryMethod = "retiro" | "envio";
export type PaymentMethod = "mercadopago" | "efectivo" | "transferencia";
export type OrderStatus =
  | "nuevo"
  | "en_preparacion"
  | "listo"
  | "entregado"
  | "cancelado";

// Qué hacer si falta stock de algún producto del pedido.
export type SubstitutionPolicy = "reemplazar" | "no_reemplazar" | "consultar";

export type OrderItem = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  pricingMode: "retail" | "wholesale";
  refunded?: boolean;
};

export type OrderRefund = {
  itemProductId: string;
  itemName: string;
  amount: number;
  createdAt: string;
  mpRefundId?: string;
};

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type Order = {
  id: string;
  storeId?: StoreId; // los pedidos viejos no lo tienen
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryMethod: DeliveryMethod;
  address?: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  substitutionPolicy: SubstitutionPolicy;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  mpPreferenceId?: string;
  mpPaymentId?: string;
  refunds: OrderRefund[];
  refundedAmount: number;
};

export type PurchaseItem = {
  productId: string;
  name: string;
  quantity: number;
  received?: number;
};

/** Encargo a un proveedor. */
export type Purchase = {
  id: string;
  createdAt: string;
  storeId: StoreId;
  supplier: string;
  note?: string;
  status: "pendiente" | "recibido" | "cancelado";
  closedAt?: string;
  items: PurchaseItem[];
};
