import { storeAddress, StoreId } from "@/data/stores";
import { storeInfo } from "@/data/store-info";
import { formatCurrency } from "@/lib/price";
import { formatQty } from "@/lib/quantity";
import { Purchase, StaffOrder, Withdrawal } from "@/types";

// Los clientes escriben el teléfono como lo dicen: sin característica es local.
const LOCAL_AREA = storeInfo.phone.slice(0, 3);

/**
 * Lleva un celular argentino a los 10 dígitos de característica y número, sin
 * 54, 9, 0 ni 15. Null si no se reconoce.
 */
function nationalNumber(phone: string): string | null {
  let digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length > 11 && digits.startsWith("54")) digits = digits.slice(2);
  if (digits.length > 10) digits = digits.replace(/^9/, "");
  digits = digits.replace(/^0/, "");
  // El 15 va después de la característica, que tiene de 2 a 4 dígitos.
  if (digits.length === 12) digits = digits.replace(/^(11|\d{3,4}?)15/, "$1");
  if (digits.length === 9) digits = digits.replace(/^15/, "");
  if (digits.length === 7) digits = LOCAL_AREA + digits;
  return digits.length === 10 ? digits : null;
}

/** El mismo teléfono da lo mismo aunque esté escrito distinto. */
export function phoneKey(phone: string): string {
  return nationalNumber(phone) ?? phone.replace(/\D/g, "");
}

/** Si se puede abrir un chat con ese teléfono. */
export function isWhatsappPhone(phone: string): boolean {
  return nationalNumber(phone) !== null;
}

/** Abre WhatsApp con el mensaje escrito; null si el teléfono no sirve. */
export function whatsappLink(phone: string, message: string): string | null {
  const number = nationalNumber(phone);
  return (
    number && `https://wa.me/549${number}?text=${encodeURIComponent(message)}`
  );
}

type Contact = Pick<
  StaffOrder,
  "id" | "customerName" | "deliveryMethod" | "paymentStatus" | "total"
>;

function greeting(order: Contact): string {
  return `¡Hola ${order.customerName.split(" ")[0]}! Te escribimos de ${storeInfo.name} por tu pedido #${order.id}.`;
}

export function readyMessage(order: Contact, storeId: StoreId): string {
  const ready =
    order.deliveryMethod === "retiro"
      ? `Ya está listo. Podés retirarlo en ${storeAddress(storeId)}.`
      : "Ya está listo para enviártelo.";
  const payment =
    order.paymentStatus === "paid"
      ? "Ya está pago."
      : `El total es ${formatCurrency(order.total)}.`;
  return `${greeting(order)} ${ready} ${payment}`;
}

export function onTheWayMessage(order: Contact): string {
  const payment =
    order.paymentStatus === "paid"
      ? "Ya está pago."
      : `El total es ${formatCurrency(order.total)}.`;
  return `${greeting(order)} Ya salió para tu casa. ${payment}`;
}

export function missingMessage(order: Contact, names: string[]): string {
  return `${greeting(order)} No nos queda: ${names.join(", ")}. ¿Querés que te mandemos algo similar o lo sacamos del pedido?`;
}

export function purchaseMessage(purchase: Purchase): string {
  return [
    `¡Hola! Te hacemos un encargo de ${storeInfo.name}, para ${storeAddress(purchase.storeId)}:`,
    ...purchase.items.map((i) => `• ${formatQty(i.quantity)} × ${i.name}`),
    purchase.note,
    "¿Nos confirmás? ¡Gracias!",
  ]
    .filter(Boolean)
    .join("\n");
}

export function backInStockMessage(product: string, url: string): string {
  return `¡Hola! Te escribimos de ${storeInfo.name}: ya tenemos ${product}. Podés pedirlo acá: ${url}`;
}

export function withdrawalMessage(withdrawal: Withdrawal): string {
  return `¡Hola ${withdrawal.name.split(" ")[0]}! Te escribimos de ${storeInfo.name}: recibimos tu arrepentimiento del pedido #${withdrawal.orderId}. Tu código es ${withdrawal.code}.`;
}
