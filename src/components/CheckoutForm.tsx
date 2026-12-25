"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CashField, { CashDraft, cashAmount } from "@/components/CashField";
import { useCartStore } from "@/lib/cart-store";
import CouponField from "@/components/CouponField";
import { applyCoupon, formatCurrency, priceLine } from "@/lib/price";
import { stores, storeAddress } from "@/data/stores";
import { useStoreStatus, useTimeSlots } from "@/components/HoursProvider";
import { Customer, fullAddress, useMyOrders } from "@/lib/my-orders";
import { useShop } from "@/lib/shop-store";
import { substitutionPolicyShortLabel } from "@/lib/order-labels";
import { formatShortDay, formatWanted } from "@/lib/business-day";
import { deliveryFeeFor, deliverySummary } from "@/lib/delivery-fee";
import {
  CouponTerms,
  DeliveryMethod,
  DeliverySettings,
  PaymentMethod,
  SubstitutionPolicy,
} from "@/types";
import { useHydrated } from "@/lib/use-hydrated";

export default function CheckoutForm({
  delivery,
}: {
  delivery: DeliverySettings;
}) {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  // De los mismos productos que se muestran: si no, al abrir la página con el
  // carrito guardado, el servidor y el teléfono muestran totales distintos.
  const subtotal = items.reduce((sum, i) => sum + priceLine(i).total, 0);
  const clear = useCartStore((s) => s.clear);
  const mounted = useHydrated();
  const { storeId, setStoreId } = useShop();

  const storeHours = useStoreStatus(storeId);

  // Lo que no tocó se completa con los datos de su último pedido.
  const { customer: saved, remember } = useMyOrders();
  const [draft, setDraft] = useState<Partial<Customer>>({});
  const customer = { ...saved, ...draft };
  const { name, phone, email, address } = customer;
  const edit = (field: keyof Customer) => (e: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [field]: e.target.value }));
  const [chosenMethod, setDeliveryMethod] = useState<DeliveryMethod>("retiro");
  const [chosenTime, setChosenTime] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
  const [cash, setCash] = useState<CashDraft>("");
  const [substitutionPolicy, setSubstitutionPolicy] =
    useState<SubstitutionPolicy>("consultar");
  // Solo los productos en los que eligió algo distinto.
  const [ifMissing, setIfMissing] = useState<
    Record<string, SubstitutionPolicy | undefined>
  >({});
  const [adult, setAdult] = useState(false);
  // El servidor también lo pide, por si el carrito es viejo.
  const [adultAsked, setAdultAsked] = useState(false);
  const needsAdult = adultAsked || items.some((i) => i.alcohol);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Si dejaron de enviar mientras tenía la página abierta, vuelve a retiro.
  const deliveryMethod = delivery.enabled ? chosenMethod : "retiro";
  // Con un barrio que ya no está hay que elegir otra vez.
  const zone = delivery.zones.some((z) => z.name === customer.zone)
    ? customer.zone
    : "";
  const deliveryFee =
    deliveryMethod === "envio" ? deliveryFeeFor(delivery, subtotal, zone) : 0;
  const slots = useTimeSlots(storeId);
  // La hora que eligió puede haber pasado mientras completaba el resto.
  const wantedAt = slots.some((s) => s.times.includes(chosenTime))
    ? chosenTime
    : "";

  const [coupon, setCoupon] = useState<CouponTerms | null>(null);
  const applied =
    coupon &&
    applyCoupon(
      coupon,
      items.map((i) => ({ ...priceLine(i), onSale: i.onSale }))
    );
  const discount = applied?.discount ?? 0;

  const total = subtotal - discount + (deliveryFee ?? 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (items.length === 0) return;
    if (!storeId) {
      setError("Elegí a qué local le comprás.");
      return;
    }
    if (deliveryMethod === "envio" && !/\d|s\/n/i.test(address)) {
      setError("Poné la calle y la altura. Si no tiene número, escribí s/n.");
      return;
    }

    if (deliveryMethod === "envio" && subtotal < delivery.minTotal) {
      setError(
        `La compra mínima para envío es de ${formatCurrency(delivery.minTotal)}.`
      );
      return;
    }

    if (needsAdult && !adult) {
      setError("Confirmá que sos mayor de 18 años para llevar alcohol.");
      return;
    }

    const cashWith =
      paymentMethod === "efectivo" ? cashAmount(cash, total) : undefined;
    if (cashWith === null) {
      setError(
        cash === ""
          ? "Decinos con cuánto vas a pagar, así te llevamos el vuelto."
          : "Lo que vas a pagar no alcanza para el total."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId,
          customerName: name,
          customerPhone: phone,
          customerEmail: email || undefined,
          deliveryMethod,
          address:
            deliveryMethod === "envio" ? fullAddress(customer) : undefined,
          notes: notes || undefined,
          paymentMethod,
          cashWith,
          substitutionPolicy,
          adult,
          // Los importes van para que el servidor detecte si cambiaron.
          items: items.map((item) => ({
            productId: item.productId,
            name: item.name,
            quantity: item.quantity,
            lineTotal: priceLine(item).total,
            ifMissing: ifMissing[item.productId],
          })),
          subtotal,
          deliveryFee,
          total,
          zone: deliveryMethod === "envio" ? zone || undefined : undefined,
          wantedAt: wantedAt || undefined,
          couponCode: discount > 0 ? coupon?.code : undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        // Trae el catálogo de ahora y CartSync corrige el carrito.
        if (data?.refresh) router.refresh();
        if (data?.needsAdult) setAdultAsked(true);
        if (data?.couponRejected) setCoupon(null);
        throw new Error(data?.error ?? "No se pudo crear el pedido.");
      }

      const data = await res.json();
      remember(
        {
          id: data.orderId,
          createdAt: new Date().toISOString(),
          storeId,
          total,
          items: items.map(({ productId, name, quantity }) => ({
            productId,
            name,
            quantity,
          })),
        },
        customer
      );
      clear();

      if (data.redirectUrl) {
        window.location.assign(data.redirectUrl);
      } else {
        router.push(`/pedido/${data.orderId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
      setSubmitting(false);
    }
  }

  if (mounted && items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-brand-cream">
          Tu carrito está vacío
        </h1>
        <p className="mt-2 text-brand-cream/60">
          Agregá productos antes de finalizar un pedido.
        </p>
        <Link
          href="/productos"
          className="mt-6 inline-block rounded-full bg-brand-yellow px-6 py-3 font-display font-bold text-brand-ink"
        >
          Ver productos
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Finalizar pedido
      </h1>

      <div className="mt-8 grid gap-8 md:grid-cols-[1.2fr_1fr]">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <h2 className="font-display font-bold text-brand-cream">
              Tus datos
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Nombre y apellido"
                autoComplete="name"
                value={name}
                onChange={edit("name")}
                className="rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none sm:col-span-2"
              />
              <input
                required
                type="tel"
                placeholder="Teléfono / WhatsApp"
                autoComplete="tel"
                value={phone}
                onChange={edit("phone")}
                className="rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
              />
              <input
                type="email"
                placeholder="Email (opcional)"
                autoComplete="email"
                value={email}
                onChange={edit("email")}
                className="rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
              />
            </div>
          </div>

          <div>
            <h2 className="font-display font-bold text-brand-cream">
              ¿A qué local le comprás?
            </h2>
            <div
              role="radiogroup"
              aria-label="Local"
              className="mt-3 grid gap-3 sm:grid-cols-2"
            >
              {stores.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={s.id === storeId}
                  onClick={() => {
                    setStoreId(s.id);
                    setError(null);
                  }}
                  className={`rounded-lg border px-4 py-3 text-left font-semibold text-brand-cream transition-colors ${
                    s.id === storeId
                      ? "border-brand-yellow bg-brand-yellow/10"
                      : "border-brand-yellow/20 bg-brand-black-soft"
                  }`}
                >
                  📍 {s.address}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display font-bold text-brand-cream">Entrega</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDeliveryMethod("retiro")}
                className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                  deliveryMethod === "retiro"
                    ? "border-brand-yellow bg-brand-yellow/10"
                    : "border-brand-yellow/20 bg-brand-black-soft"
                }`}
              >
                <span className="block font-semibold text-brand-cream">
                  🏪 Retiro en el local
                </span>
                <span className="text-xs text-brand-cream/60">
                  {storeId ? storeAddress(storeId) : "Elegí primero el local"}
                </span>
              </button>
              {delivery.enabled && (
                <button
                  type="button"
                  onClick={() => setDeliveryMethod("envio")}
                  className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                    deliveryMethod === "envio"
                      ? "border-brand-yellow bg-brand-yellow/10"
                      : "border-brand-yellow/20 bg-brand-black-soft"
                  }`}
                >
                  <span className="block font-semibold text-brand-cream">
                    🛵 Envío a domicilio
                  </span>
                  <span className="text-xs text-brand-cream/60">
                    {deliverySummary(delivery)}
                  </span>
                </button>
              )}
            </div>

            {deliveryMethod === "envio" && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {delivery.zones.length > 0 && (
                  <select
                    required
                    aria-label="Barrio"
                    value={zone}
                    onChange={edit("zone")}
                    className="rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none sm:col-span-2"
                  >
                    <option value="">Elegí tu barrio</option>
                    {delivery.zones.map(({ name }) => {
                      const fee = deliveryFeeFor(delivery, subtotal, name);
                      return (
                        <option key={name} value={name}>
                          {`${name} (${fee ? formatCurrency(fee) : "gratis"})`}
                        </option>
                      );
                    })}
                  </select>
                )}
                {(
                  [
                    ["address", "Calle y altura", "address-line1"],
                    ["floor", "Piso y depto (opcional)", "address-line2"],
                    ["between", "Entre qué calles (opcional)", "off"],
                    ["reference", "Referencia (opcional)", "off"],
                  ] as const
                ).map(([field, label, autoComplete]) => (
                  <input
                    key={field}
                    required={field === "address"}
                    maxLength={80}
                    placeholder={label}
                    aria-label={label}
                    autoComplete={autoComplete}
                    value={customer[field]}
                    onChange={edit(field)}
                    className="rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
                  />
                ))}
              </div>
            )}
          </div>

          {slots.length > 0 && (
            <label className="font-display font-bold text-brand-cream">
              ¿Para cuándo?
              <select
                value={wantedAt}
                onChange={(e) => {
                  setChosenTime(e.target.value);
                  setError(null);
                }}
                className="mt-3 block w-full rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 font-sans font-normal text-brand-cream focus:border-brand-yellow focus:outline-none"
              >
                <option value="">Lo antes posible</option>
                {slots.map(({ day, times }) => (
                  <optgroup key={day} label={formatShortDay(day)}>
                    {times.map((time) => (
                      <option key={time} value={time}>
                        {formatWanted(time)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          )}

          <div>
            <h2 className="font-display font-bold text-brand-cream">Pago</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {(
                [
                  { value: "efectivo", label: "💵 Efectivo" },
                  { value: "transferencia", label: "🏦 Transferencia" },
                  { value: "mercadopago", label: "💳 Mercado Pago" },
                ] as { value: PaymentMethod; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPaymentMethod(opt.value)}
                  className={`rounded-lg border px-3 py-3 text-sm font-semibold transition-colors ${
                    paymentMethod === opt.value
                      ? "border-brand-yellow bg-brand-yellow/10 text-brand-cream"
                      : "border-brand-yellow/20 bg-brand-black-soft text-brand-cream/70"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {paymentMethod === "efectivo" && (
              <CashField value={cash} onChange={setCash} total={total} />
            )}
            {paymentMethod === "transferencia" && (
              <p className="mt-2 text-xs text-brand-cream/50">
                Coordinamos la transferencia al confirmar el pedido.
              </p>
            )}
          </div>

          <div>
            <h2 className="font-display font-bold text-brand-cream">
              Si falta algún producto
            </h2>
            <p className="mt-1 text-xs text-brand-cream/50">
              Puede pasar que algo se haya agotado justo antes de preparar tu
              pedido. Elegí qué preferís que hagamos en ese caso.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {(
                [
                  {
                    value: "reemplazar",
                    label: "🔄 Reemplazarlo a criterio del local",
                    hint: "Te mandamos algo similar, sin consultarte antes.",
                  },
                  {
                    value: "consultar",
                    label: "💬 Consultarme por WhatsApp",
                    hint: "Te escribimos antes de reemplazar cualquier cosa.",
                  },
                  {
                    value: "no_reemplazar",
                    label: "🚫 No reemplazarlo",
                    hint: "Lo sacamos del pedido y se descuenta del total.",
                  },
                ] as {
                  value: SubstitutionPolicy;
                  label: string;
                  hint: string;
                }[]
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSubstitutionPolicy(opt.value)}
                  className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                    substitutionPolicy === opt.value
                      ? "border-brand-yellow bg-brand-yellow/10"
                      : "border-brand-yellow/20 bg-brand-black-soft"
                  }`}
                >
                  <span className="block font-semibold text-brand-cream">
                    {opt.label}
                  </span>
                  <span className="text-xs text-brand-cream/60">
                    {opt.hint}
                  </span>
                </button>
              ))}
            </div>
            {items.length > 1 && (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer py-1 font-semibold text-brand-yellow">
                  Elegir algo distinto en algún producto
                </summary>
                <ul className="mt-2 flex flex-col gap-3">
                  {items.map((item) => (
                    <li key={item.productId}>
                      <label className="flex flex-col gap-1 text-brand-cream/80">
                        {item.name}
                        <select
                          value={ifMissing[item.productId] ?? ""}
                          onChange={(e) => {
                            const policy = e.target.value as
                              | SubstitutionPolicy
                              | "";
                            setIfMissing((all) => ({
                              ...all,
                              [item.productId]: policy || undefined,
                            }));
                          }}
                          className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none"
                        >
                          <option value="">Igual que el resto</option>
                          {Object.entries(substitutionPolicyShortLabel).map(
                            ([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            )
                          )}
                        </select>
                      </label>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>

          <CouponField
            coupon={coupon}
            discount={discount}
            missing={applied?.missing ?? 0}
            onChange={(next) => {
              setCoupon(next);
              setError(null);
            }}
          />

          <textarea
            placeholder="Notas para tu pedido (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
          />

          {needsAdult && (
            <div className="rounded-lg border border-brand-red/40 bg-brand-red/10 p-4">
              <label className="flex items-start gap-3 font-semibold text-brand-cream">
                <input
                  type="checkbox"
                  checked={adult}
                  onChange={(e) => {
                    setAdult(e.target.checked);
                    setError(null);
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-brand-red"
                />
                Soy mayor de 18 años y voy a mostrar el DNI al recibir el
                pedido.
              </label>
              <p className="mt-2 text-xs text-brand-cream/70">
                Beber con moderación. Prohibida su venta a menores de 18 años.
              </p>
            </div>
          )}

          {storeHours && !storeHours.open && !wantedAt && (
            <p className="rounded-lg border border-brand-yellow/40 bg-brand-yellow/10 px-4 py-3 text-sm text-brand-cream">
              <strong>{storeHours.text}.</strong> Podés pedir igual: lo
              preparamos cuando abra.
            </p>
          )}

          {error && <p className="text-sm text-brand-red">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-brand-red py-3 font-display font-bold text-white transition-colors hover:bg-brand-red-dark disabled:opacity-60"
          >
            {submitting ? "Procesando..." : "Confirmar pedido"}
          </button>
        </form>

        <aside className="h-fit rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5">
          <h2 className="font-display font-bold text-brand-cream">Resumen</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-2">
                <span className="text-brand-cream/80">
                  {item.quantity}× {item.name}
                </span>
                <span className="text-brand-cream/60">
                  {formatCurrency(priceLine(item).total)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t border-brand-yellow/10 pt-3 text-sm">
            <div className="flex justify-between text-brand-cream/70">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-green-400 light:text-green-700">
                <span>Cupón {coupon!.code}</span>
                <span>−{formatCurrency(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-brand-cream/70">
              <span>Envío</span>
              <span>
                {deliveryFee === null
                  ? "Elegí el barrio"
                  : deliveryFee === 0
                    ? "Gratis"
                    : formatCurrency(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between pt-2 font-display text-lg font-extrabold text-brand-yellow">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
