"use client";

export default function QuantityStepper({
  quantity,
  onChange,
  min = 1,
  max = null,
  size = "md",
}: {
  quantity: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number | null; // null = sin tope
  size?: "sm" | "md";
}) {
  const dim =
    size === "sm" ? "h-9 w-9 text-base sm:h-8 sm:w-8" : "h-9 w-9 text-base";

  return (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, quantity - 1))}
        className={`${dim} flex items-center justify-center rounded-full bg-brand-black-soft text-brand-yellow font-bold hover:bg-brand-yellow/20`}
        aria-label="Restar"
      >
        −
      </button>
      <span className="w-6 text-center font-semibold tabular-nums">
        {quantity}
      </span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={max !== null && quantity >= max}
        className={`${dim} flex items-center justify-center rounded-full bg-brand-black-soft text-brand-yellow font-bold hover:bg-brand-yellow/20 disabled:opacity-30`}
        aria-label="Sumar"
      >
        +
      </button>
    </div>
  );
}
