import { StoreId } from "@/data/stores";

export type Category = {
  slug: string;
  name: string;
  emoji: string;
  /** Fondo claro detrás del dibujo mientras el producto no tenga foto. */
  tint: string;
};

/** Horario de un día; null es cerrado. */
export type DayHours = { open: string; close: string } | null;

export type Schedule = {
  week: DayHours[]; // de domingo a sábado
  days: Record<string, DayHours>; // fechas con un horario distinto
};

export type Schedules = Record<StoreId, Schedule>;

/** Oferta de un producto; un número es el porcentaje de descuento. */
export type Promo = "3x2" | "2x1" | number;

export type OfferInput = {
  promo: Promo;
  productIds: string[];
  startsOn?: string; // primera jornada; sin fecha, desde ya
  endsOn?: string; // última jornada, incluida; sin fecha, hasta apagarla
};

export type Offer = OfferInput & { id: string; active: boolean };

export type PricingMode = "retail" | "wholesale" | "promo";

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
  promo?: Promo; // de la oferta que lo incluye hoy
  promoUntil?: string; // último día de esa oferta
  active: boolean;
  alcohol: boolean; // solo para mayores de 18
  soldOutAt: StoreId[]; // locales donde se agotó; "sin contar" no es agotado
  createdAt: string;
  updatedAt: string;
};

export type StockSection = "mercaderia" | "descartables";

/** Datos internos del panel: no se mandan a la tienda pública. */
export type AdminProduct = Product & {
  section: StockSection;
  unitsPerBox?: number; // de la última carga por caja
  countByBox: boolean; // el stock se guarda en unidades y se muestra en cajas
  barcodes: string[]; // puede tener varios, por ejemplo uno por gusto
  cost?: number; // lo que les cuesta a los dueños
  alertName?: string; // en plural, para el aviso: "cajas de pizza"
};

/** Un producto con sus cantidades en un local. */
export type StoreProduct = AdminProduct & {
  stock: number | null; // null = sin contar
  minStock: number | null; // null = sin alerta
};

export type StockMovementType =
  | "ingreso"
  | "baja"
  | "pase"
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
  refId?: string; // id de la venta, el pedido, el encargo o la carga
  staffName?: string; // empleado que lo cargó
};

export type StockAlert = {
  productId: string;
  storeId: StoreId;
  message: string;
  stock: number;
  left: string; // "3 cajas y 2 unidades"
  section: StockSection;
};

export type SaleItem = {
  productId: string;
  name: string;
  section: StockSection;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  pricingMode: PricingMode;
  promo?: Promo; // la que se le aplicó
  cost?: number; // de una unidad, el día de la venta
};

export type Sale = {
  id: string;
  storeId: StoreId;
  createdAt: string;
  items: SaleItem[];
  total: number;
  paymentMethod?: SalePayment; // las ventas viejas no lo tienen
  voidedAt?: string;
};

/** Cómo se cobró una venta de mostrador. */
export type SalePayment = PaymentMethod | "tarjeta";

/** Plata que entró en una jornada, por medio de pago. */
export type CashDay = {
  counter: Record<SalePayment | "sin_anotar", number>;
  online: Record<PaymentMethod, number>;
  /** Pedidos de ese día que todavía no se cobraron. */
  pendingCount: number;
  pendingTotal: number;
};

export type CashClosingInput = {
  opening: number; // con cuánto empezó la caja
  withdrawn: number; // lo que se sacó durante el día
  counted: number;
  note?: string;
};

export type CashClosing = CashClosingInput & {
  expected: number; // lo que tenía que haber al momento de cerrar
  closedAt: string;
};

/** Lo vendido en una jornada, por dónde y qué. */
export type DayTotals = Record<StockSection, number> & {
  counter: number;
  counterCount: number;
  online: number;
  onlineCount: number;
  delivery: number;
  total: number;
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
  alcohol: boolean;
};

export type CartItem = {
  productId: string;
  name: string;
  slug: string;
  unit: string;
  unitPriceRetail: number;
  unitPriceWholesale?: number;
  wholesaleMinQty?: number;
  promo?: Promo;
  alcohol?: boolean; // los carritos viejos no lo tienen
  onSale?: boolean; // igual
  quantity: number;
};

export type DeliveryMethod = "retiro" | "envio";
export type PaymentMethod = "mercadopago" | "efectivo" | "transferencia";
export type OrderStatus =
  | "nuevo"
  | "en_preparacion"
  | "listo"
  | "en_camino" // solo los envíos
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
  pricingMode: PricingMode;
  promo?: Promo; // la que se le aplicó
  refunded?: boolean;
  alcohol?: boolean;
  ifMissing?: SubstitutionPolicy; // si eligió algo distinto al resto
};

export type OrderRefund = {
  itemProductId: string;
  itemName: string;
  amount: number;
  createdAt: string;
  mpRefundId?: string;
};

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

/** Marca de quien arma el pedido sobre cada producto. */
export type PreparationMark = "listo" | "falta" | "reemplazado";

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
  missingAmount: number; // lo que faltó antes de cobrar: no se cobra
  expiredAt?: string; // se canceló solo porque nadie lo pagó
  preparation: Record<string, PreparationMark>; // por productId
  preparedBy?: string; // empleado que lo armó
  deliveredBy?: string; // empleado que lo lleva o lo entregó
  cashWith?: number; // en efectivo: con cuánto paga
  collectedAt?: string; // cuándo entró la plata
  couponCode?: string;
  wantedAt?: string; // para cuándo lo quiere; si no, cuanto antes
  discount?: number; // lo que rebajó el cupón, ya restado de cada producto
};

export type PurchaseItem = {
  productId: string;
  name: string;
  quantity: number; // siempre en unidades
  received?: number;
  unitsPerBox?: number; // si se encargó por cajas
};

export type SupplierInput = {
  name: string;
  phone?: string;
  note?: string;
  productIds: string[]; // lo que trae
};

export type Supplier = SupplierInput & { id: string };

/** Mercadería que hay que vender antes de una fecha. */
export type Expiration = {
  id: string;
  productId: string;
  section: StockSection;
  name: string;
  storeId: StoreId;
  day: string;
  quantity: number | null; // cuánto llegó con esa fecha
  countByBox: boolean;
  unitsPerBox: number | null;
};

/** Algo que está por vencer o ya venció, para los avisos. */
export type ExpirationAlert = {
  id: string;
  section: StockSection;
  storeId: StoreId;
  message: string;
};

/** Cómo se cobran los envíos. Lo cambian los dueños desde el panel. */
export type DeliverySettings = {
  enabled: boolean;
  fee: number; // si no hay barrios cargados
  freeFrom: number | null; // null = nunca es gratis
  minTotal: number; // compra mínima, 0 si no tiene
  zones: { name: string; fee: number }[]; // barrios a los que llegan
};

/** Un cliente que se arrepintió de una compra. */
export type Withdrawal = {
  code: string;
  orderId: string; // como lo escribió: puede no existir
  name: string;
  phone: string;
  note?: string;
  createdAt: string;
  doneAt?: string;
  known: boolean; // si ese pedido existe
};

/** Lo que rebaja un cupón: un porcentaje o un monto fijo, nunca los dos. */
export type CouponTerms = {
  code: string;
  percent?: number;
  amount?: number;
  minTotal: number; // compra mínima, 0 si no tiene
};

export type CouponInput = CouponTerms & {
  firstOnly: boolean; // solo para quien nunca compró
  maxUses?: number;
  endsOn?: string;
};

export type Coupon = CouponInput & {
  active: boolean;
  uses: number;
  discounted: number; // lo que rebajó en total
};

/** Cartel del inicio de la tienda. */
export type BannerInput = {
  title: string;
  text?: string;
  link?: string; // página de la tienda que abre
  startsOn?: string;
  endsOn?: string;
};

export type Banner = BannerInput & {
  id: string;
  image?: string;
  active: boolean;
};

/** Un cliente que quiere saber cuándo vuelve un producto. */
export type StockRequest = {
  id: string;
  productId: string;
  storeId?: StoreId; // sin local, cualquiera de los dos
  phone: string;
  createdAt: string;
};

/** Un producto que esperan, con dónde ya hay. */
export type WaitedProduct = {
  productId: string;
  section: StockSection;
  name: string;
  slug: string;
  requests: (StockRequest & { available: boolean })[];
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

export type Staff = { id: string; name: string; storeId: StoreId };

/** Lo que ve un empleado de un pedido: sin precios de cada producto. */
export type StaffOrder = Pick<
  Order,
  | "id"
  | "createdAt"
  | "status"
  | "customerName"
  | "customerPhone"
  | "deliveryMethod"
  | "address"
  | "notes"
  | "substitutionPolicy"
  | "paymentMethod"
  | "paymentStatus"
  | "preparedBy"
  | "deliveredBy"
  | "cashWith"
  | "wantedAt"
> & {
  total: number; // lo que hay que cobrar si no está pago
  hasAlcohol: boolean;
  toRefund: boolean; // ya estaba pago y faltó algo
  items: {
    productId: string;
    name: string;
    quantity: number;
    mark?: PreparationMark;
    ifMissing: SubstitutionPolicy;
  }[];
};

/** Producto para cargar mercadería: sin precios ni cantidades. */
export type StaffProduct = {
  id: string;
  name: string;
  unit: string;
  unitsPerBox: number | null;
  barcodes: string[];
};

/** Uno de los dueños, con su propia clave del panel. */
export type Owner = { id: string; name: string };

/** Una carga hecha por un empleado. */
export type StaffLoad = {
  id: number;
  name: string;
  quantity: number;
  note: string | null;
  createdAt: string;
};
