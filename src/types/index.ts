export type Category = {
  slug: string;
  name: string;
  emoji: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string; // Category["slug"]
  description: string;
  unit: string; // "unidad", "kg", "pack x6", etc.
  image?: string; // ruta en /public/products, opcional
  retailPrice: number;
  wholesalePrice?: number;
  wholesaleMinQty?: number;
  featured: boolean;
  onSale: boolean;
  originalPrice?: number; // precio "antes de la oferta", para mostrar el descuento
  active: boolean;
  createdAt: string;
  updatedAt: string;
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
