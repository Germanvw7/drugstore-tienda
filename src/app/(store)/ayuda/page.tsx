import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import WhatsAppLink from "@/components/WhatsAppLink";
import { storeInfo } from "@/data/store-info";
import { stores } from "@/data/stores";
import { getDeliverySettings } from "@/lib/delivery";
import { deliverySummary } from "@/lib/delivery-fee";
import { formatCurrency } from "@/lib/price";

export const metadata: Metadata = {
  title: `Preguntas frecuentes | ${storeInfo.name}`,
  description: "Envíos, retiro, pagos, faltantes y compras por mayor.",
};

const linkClass = "font-semibold text-brand-yellow hover:underline";

export default async function HelpPage() {
  const delivery = await getDeliverySettings();
  const questions: { question: string; answer: ReactNode }[] = [
    {
      question: "¿Hacen envíos?",
      answer: delivery.enabled ? (
        <>
          <p>Sí. {deliverySummary(delivery)}.</p>
          {delivery.zones.length > 0 && (
            <ul className="mt-2 list-disc pl-5">
              {delivery.zones.map((z) => (
                <li key={z.name}>
                  {z.name}: {z.fee === 0 ? "gratis" : formatCurrency(z.fee)}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        "Por ahora no. Podés pedir en la página y retirarlo en el local."
      ),
    },
    {
      question: "¿Dónde retiro mi pedido?",
      answer: (
        <>
          En el local que elijas: {stores.map((s) => s.address).join(" o ")}.{" "}
          <Link href="/locales" className={linkClass}>
            Ver horarios
          </Link>
        </>
      ),
    },
    {
      question: "¿Puedo elegir la hora?",
      answer:
        "Sí. Al pedir elegís una hora de hoy o de mañana, o lo antes posible. Si el local está cerrado lo preparamos cuando abra.",
    },
    {
      question: "¿Cómo puedo pagar?",
      answer:
        "Con Mercado Pago, con transferencia o en efectivo al recibirlo. Si pagás en efectivo te preguntamos con cuánto, para llevarte el vuelto.",
    },
    {
      question: "¿Qué pasa si falta algo de lo que pedí?",
      answer:
        "Lo elegís al pedir, para todo el pedido o producto por producto: que te escribamos antes, que lo reemplacemos por algo similar, o que lo saquemos y no te lo cobremos.",
    },
    {
      question: "¿Cómo sigo mi pedido?",
      answer: (
        <>
          En{" "}
          <Link href="/mis-pedidos" className={linkClass}>
            Mis pedidos
          </Link>
          , desde el mismo teléfono con el que pediste. No hace falta crear una
          cuenta.
        </>
      ),
    },
    {
      question: "¿Qué guardan de mí?",
      answer:
        "Los datos que escribís en cada pedido, para prepararlo y entregarlo. En tu teléfono quedan además tus pedidos y favoritos, y en Mis pedidos podés borrarlos. También contamos cuánta gente entra y qué se busca, sin guardar quién fue.",
    },
    {
      question: "¿Venden por mayor?",
      answer:
        "Sí. En los productos con precio mayorista, al llegar a la cantidad mínima el precio baja solo en el carrito.",
    },
    {
      question: "¿Puedo comprar alcohol?",
      answer: "Solo si sos mayor de 18 años. Te pedimos el DNI al entregarlo.",
    },
    {
      question: "¿Cómo cancelo una compra?",
      answer: (
        <>
          Con el{" "}
          <Link href="/arrepentimiento" className={linkClass}>
            botón de arrepentimiento
          </Link>
          . Te damos un código en el momento.
        </>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Preguntas frecuentes
      </h1>
      <div className="mt-6 divide-y divide-brand-yellow/10 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft">
        {questions.map(({ question, answer }) => (
          <details key={question} className="px-5 py-4">
            <summary className="cursor-pointer font-display text-lg font-bold text-brand-cream">
              {question}
            </summary>
            <div className="mt-2 text-brand-cream/80">{answer}</div>
          </details>
        ))}
      </div>
      <p className="mb-3 mt-8 text-center text-brand-cream/70">
        ¿Tenés otra duda?
      </p>
      <WhatsAppLink href={`https://wa.me/${storeInfo.whatsappNumber}`}>
        Escribinos por WhatsApp
      </WhatsAppLink>
    </div>
  );
}
