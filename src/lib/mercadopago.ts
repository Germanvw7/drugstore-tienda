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

export async function createPreference(order: Order, baseUrl: string) {
  const client = getClient();
  const preference = new Preference(client);

  const items = order.items.map((item) => ({
    id: item.productId,
    title: item.name,
    quantity: item.quantity,
    unit_price: item.unitPrice,
    currency_id: "ARS",
  }));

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

/** Reintegro parcial (o total, si se omite `amount`) sobre un pago ya acreditado. */
export async function refundPayment(paymentId: string, amount?: number) {
  const client = getClient();
  return new PaymentRefund(client).create({
    payment_id: paymentId,
    body: amount !== undefined ? { amount } : undefined,
  });
}
