import {
  MercadoPagoConfig,
  Preference,
  Payment,
  PaymentRefund,
} from "mercadopago";
import { Order } from "@/types";

function getClient() {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error(
      "Falta MP_ACCESS_TOKEN en el entorno. Configurá tus credenciales de Mercado Pago en .env.local"
    );
  }
  return new MercadoPagoConfig({ accessToken });
}

/** Tiempo para pagar: mientras tanto, la mercadería queda apartada. */
export const PAY_WITHIN_MS = 30 * 60 * 1000;

/** Con el desfase horario escrito, como lo pide Mercado Pago. */
function mpDate(ms: number): string {
  return new Date(ms).toISOString().replace("Z", "+00:00");
}

export async function createPreference(order: Order, baseUrl: string) {
  const client = getClient();
  const preference = new Preference(client);

  const items = order.items.map((item) => {
    // Con 3x2 o cupón, la cantidad por el precio no da el total: va en un
    // solo renglón.
    const whole = item.unitPrice * item.quantity !== item.lineTotal;
    const free = item.promo === "3x2" || item.promo === "2x1";
    return {
      id: item.productId,
      title: whole
        ? `${item.quantity} × ${item.name}${free ? ` (${item.promo})` : ""}`
        : item.name,
      quantity: whole ? 1 : item.quantity,
      unit_price: whole ? item.lineTotal : item.unitPrice,
      currency_id: "ARS",
    };
  });

  if (order.deliveryFee > 0) {
    items.push({
      id: "envio",
      title: "Costo de envío",
      quantity: 1,
      unit_price: order.deliveryFee,
      currency_id: "ARS",
    });
  }

  const result = await preference.create({
    body: {
      items,
      payer: {
        name: order.customerName,
        phone: { number: order.customerPhone },
      },
      external_reference: order.id,
      expires: true,
      expiration_date_from: mpDate(Date.parse(order.createdAt)),
      expiration_date_to: mpDate(Date.parse(order.createdAt) + PAY_WITHIN_MS),
      // Rapipago y Pago Fácil tardan más en acreditarse que ese plazo.
      payment_methods: { excluded_payment_types: [{ id: "ticket" }] },
      back_urls: {
        success: `${baseUrl}/pedido/${order.id}`,
        pending: `${baseUrl}/pedido/${order.id}`,
        failure: `${baseUrl}/pedido/${order.id}`,
      },
      auto_return: "approved",
      notification_url: `${baseUrl}/api/mercadopago/webhook`,
    },
  });

  return result;
}

export async function getPayment(paymentId: string) {
  const client = getClient();
  return new Payment(client).get({ id: paymentId });
}

/** Todos los intentos de pago de un pedido. */
export async function listPayments(orderId: string) {
  const { results } = await new Payment(getClient()).search({
    options: { external_reference: orderId },
  });
  return results ?? [];
}

/** Reintegro parcial (o total, si se omite `amount`) sobre un pago ya acreditado. */
export async function refundPayment(paymentId: string, amount?: number) {
  const client = getClient();
  return new PaymentRefund(client).create({
    payment_id: paymentId,
    body: amount !== undefined ? { amount } : undefined,
  });
}
