"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { nanoid } from "nanoid";
import ScanButton from "@/components/ScanButton";
import { StoreId } from "@/data/stores";
import {
  formatCurrency,
  pricedProduct,
  priceLine,
  pricingNote,
  promoLabel,
} from "@/lib/price";
import { salePayments } from "@/lib/order-labels";
import { roundQty, stockLabel } from "@/lib/quantity";
import { sectionLabel, sections } from "@/lib/sections";
import { notifyStockChanged } from "@/lib/stock-events";
import { matchesSearch } from "@/lib/search";
import { SalePayment, StoreProduct, StockSection } from "@/types";

// La cantidad es texto mientras se escribe, para poder borrar y tipear "0,5".
type Line = { product: StoreProduct; quantity: string };

function readLine({ product, quantity }: Line) {
  const qty = Number(quantity.replace(",", "."));
  const valid = Number.isFinite(qty) && roundQty(qty) > 0;
  const rounded = valid ? roundQty(qty) : 0;
  const price = priceLine(pricedProduct(product, rounded));
  return {
    valid,
    quantity: rounded,
    unitPrice: price.unitPrice,
    note: pricingNote({ pricingMode: price.mode, promo: product.promo }),
    total: price.total,
    short: product.stock !== null && rounded > product.stock,
  };
}

function ProductPicker({
  section,
  products,
  onAdd,
}: {
  section: StockSection;
  products: StoreProduct[];
  onAdd: (product: StoreProduct) => void;
}) {
  const [search, setSearch] = useState("");
  const visible = products.filter((p) => matchesSearch(p.name, search));

  return (
    <section
      aria-label={sectionLabel[section]}
      className="flex flex-col rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-4"
    >
      <h2 className="font-display text-lg font-bold text-brand-cream">
        {sectionLabel[section]}
      </h2>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar..."
        aria-label={`Buscar en ${sectionLabel[section]}`}
        className="mt-3 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-sm text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
      />
      <ul className="scrollbar-thin mt-3 flex max-h-80 flex-col gap-1 overflow-y-auto">
        {visible.length === 0 && (
          <li className="py-2 text-sm text-brand-cream/60">
            No hay productos con ese nombre.
          </li>
        )}
        {visible.map((p) => {
          const unpriced = p.retailPrice <= 0;
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onAdd(p)}
                disabled={unpriced}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-brand-yellow/10 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-brand-cream">
                    {p.name}
                  </span>
                  <span className="text-xs text-brand-cream/60">
                    {p.stock === null
                      ? "Sin contar"
                      : `Stock: ${stockLabel(p.stock, p)}`}
                    {p.promo && ` · ${promoLabel(p.promo)}`}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-brand-yellow">
                  {unpriced ? "Falta el precio" : formatCurrency(p.retailPrice)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function SaleRegister({
  products,
  storeId,
}: {
  products: StoreProduct[];
  storeId: StoreId;
}) {
  const router = useRouter();
  const [lines, setLines] = useState<Line[]>([]);
  // Identifica esta venta: si se reintenta por un corte, no se carga dos veces.
  const [saleId, setSaleId] = useState(() => nanoid(12));
  const [payment, setPayment] = useState<SalePayment>("efectivo");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    kind: "ok" | "error" | "short";
    text: string;
  } | null>(null);

  const priced = lines.map((line) => ({
    product: line.product,
    typed: line.quantity,
    ...readLine(line),
  }));
  const total = priced.reduce((sum, l) => sum + l.total, 0);
  const canSave = lines.length > 0 && priced.every((l) => l.valid) && !saving;

  function add(product: StoreProduct) {
    setMessage(null);
    setLines((current) => {
      const existing = current.find((l) => l.product.id === product.id);
      if (!existing) return [...current, { product, quantity: "1" }];
      return current.map((l) =>
        l === existing
          ? { ...l, quantity: String(roundQty(readLine(l).quantity + 1)) }
          : l
      );
    });
  }

  /** El lector queda abierto, para pasar un producto atrás de otro. */
  function scan(code: string): string {
    const product = products.find((p) => p.barcodes.includes(code));
    if (!product) return `El código ${code} no está en ningún producto.`;
    if (product.retailPrice <= 0) return `${product.name}: falta el precio.`;
    add(product);
    return `${product.name}: sumado`;
  }

  function setQuantity(id: string, quantity: string) {
    setMessage(null);
    setLines((current) =>
      current.map((l) => (l.product.id === id ? { ...l, quantity } : l))
    );
  }

  async function save(allowNegative: boolean) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: saleId,
          storeId,
          allowNegative,
          paymentMethod: payment,
          items: priced.map((l) => ({
            productId: l.product.id,
            quantity: l.quantity,
          })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage({
          kind: data?.code === "short" ? "short" : "error",
          text: data?.error ?? "No se pudo registrar la venta.",
        });
        return;
      }
      setLines([]);
      setSaleId(nanoid(12));
      setPayment("efectivo");
      setMessage({
        kind: "ok",
        text: `Venta registrada: ${formatCurrency(data.sale.total)}.`,
      });
      notifyStockChanged();
      router.refresh();
    } catch {
      setMessage({
        kind: "error",
        text: "No se pudo conectar. Podés tocar de nuevo: la venta no se carga dos veces.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="mt-6">
        <ScanButton onCode={scan} label="Escanear productos" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr_1.1fr] lg:items-start">
        {sections.map((s) => (
          <ProductPicker
            key={s}
            section={s}
            products={products.filter((p) => p.section === s)}
            onAdd={add}
          />
        ))}

        <section
          id="venta-actual"
          aria-label="Venta actual"
          className="scroll-mt-4 rounded-2xl border border-brand-yellow/40 p-4"
        >
          <h2 className="font-display text-lg font-bold text-brand-cream">
            Venta actual
          </h2>

          {lines.length === 0 ? (
            <p className="mt-3 text-sm text-brand-cream/60">
              Tocá un producto para sumarlo a la venta.
            </p>
          ) : (
            sections.map((s) => {
              const inSection = priced.filter((l) => l.product.section === s);
              if (inSection.length === 0) return null;
              return (
                <div key={s} className="mt-4">
                  <h3 className="text-sm font-semibold text-brand-cream/60">
                    {sectionLabel[s]}
                  </h3>
                  <ul className="divide-y divide-brand-yellow/10">
                    {inSection.map((l) => (
                      <li key={l.product.id} className="py-3">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-brand-cream">
                            {l.product.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setMessage(null);
                              setLines((current) =>
                                current.filter(
                                  (x) => x.product.id !== l.product.id
                                )
                              );
                            }}
                            aria-label={`Quitar ${l.product.name}`}
                            className="px-1 text-brand-red"
                          >
                            ✕
                          </button>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-3">
                          <input
                            inputMode="decimal"
                            aria-label={`Cantidad de ${l.product.name}`}
                            value={l.typed}
                            onChange={(e) =>
                              setQuantity(l.product.id, e.target.value)
                            }
                            onFocus={(e) => e.target.select()}
                            className="w-20 rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-1.5 text-center text-brand-cream focus:border-brand-yellow focus:outline-none"
                          />
                          <span className="flex-1 text-xs text-brand-cream/70">
                            × {formatCurrency(l.unitPrice)}
                            {l.note && (
                              <span className="ml-1 font-semibold text-brand-yellow">
                                {l.note}
                              </span>
                            )}
                          </span>
                          <span className="font-semibold tabular-nums text-brand-cream">
                            {formatCurrency(l.total)}
                          </span>
                        </div>
                        {!l.valid && (
                          <p className="mt-1 text-xs text-brand-red">
                            Ingresá una cantidad mayor a cero.
                          </p>
                        )}
                        {l.short && (
                          <p className="mt-1 text-xs text-brand-red">
                            El sistema marca{" "}
                            {stockLabel(l.product.stock ?? 0, l.product)}.
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })
          )}

          <div className="mt-4 flex items-baseline justify-between border-t border-brand-yellow/15 pt-3 font-display text-xl font-extrabold text-brand-yellow">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrency(total)}</span>
          </div>

          {lines.length > 0 && (
            <fieldset className="mt-4">
              <legend className="text-sm font-semibold text-brand-cream/80">
                ¿Cómo paga?
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {salePayments.map(({ id, label }) => (
                  <label
                    key={id}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-center text-sm font-semibold focus-within:ring-2 focus-within:ring-brand-yellow ${
                      payment === id
                        ? "border-brand-yellow bg-brand-yellow text-brand-ink"
                        : "border-brand-yellow/20 text-brand-cream/80"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={payment === id}
                      onChange={() => setPayment(id)}
                      className="sr-only"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {message && (
            <p
              role={message.kind === "ok" ? "status" : "alert"}
              className={`mt-3 text-sm ${
                message.kind === "ok"
                  ? "text-green-400 light:text-green-700"
                  : "text-brand-red"
              }`}
            >
              {message.text}
            </p>
          )}

          {message?.kind === "short" ? (
            <button
              type="button"
              disabled={!canSave}
              onClick={() => save(true)}
              className="mt-3 w-full rounded-full border border-brand-red py-3 font-display font-bold text-brand-red disabled:opacity-50"
            >
              Vender igual y recontar después
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSave}
              onClick={() => save(false)}
              className="mt-3 w-full rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-50"
            >
              {saving ? "Registrando..." : "Registrar venta"}
            </button>
          )}
        </section>

        {lines.length > 0 && (
          <a
            href="#venta-actual"
            className="sticky bottom-3 z-10 flex items-center justify-between rounded-full bg-brand-yellow px-5 py-3 font-display font-bold text-brand-ink shadow-lg lg:hidden"
          >
            <span>
              Ver venta ({lines.length}{" "}
              {lines.length === 1 ? "producto" : "productos"})
            </span>
            <span className="tabular-nums">{formatCurrency(total)}</span>
          </a>
        )}
      </div>
    </>
  );
}
