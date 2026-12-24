"use client";

import { useRouter } from "next/navigation";
import { ReactNode, useState } from "react";
import { StoreId, storeAddress, stores } from "@/data/stores";
import { formatDay } from "@/lib/business-day";
import {
  formatHours,
  groupStores,
  hoursOn,
  MONDAY_FIRST,
  weekdayName,
} from "@/lib/hours";
import { send } from "@/lib/send";
import { DayHours, Schedule, Schedules } from "@/types";

const timeClass =
  "rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-2 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none disabled:opacity-40 scheme-dark light:scheme-light";
const saveClass =
  "mt-4 w-full rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-40";
const DEFAULT_HOURS = { open: "10:00", close: "00:00" };

/** Abre, cierra, o cerrado todo el día. */
function HoursFields({
  label,
  value,
  onChange,
}: {
  label: string;
  value: DayHours;
  onChange: (next: DayHours) => void;
}) {
  // Al destildar "Cerrado" vuelve lo que estaba escrito.
  const [last, setLast] = useState(value ?? DEFAULT_HOURS);
  const time = (key: "open" | "close", name: string) => (
    <input
      type="time"
      required
      disabled={!value}
      value={(value ?? last)[key]}
      onChange={(e) => {
        const next = { ...last, [key]: e.target.value };
        setLast(next);
        onChange(next);
      }}
      aria-label={`${label}: ${name}`}
      className={timeClass}
    />
  );
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-brand-cream/80">
      {time("open", "abre")}
      <span>a</span>
      {time("close", "cierra")}
      <label className="ml-auto flex items-center gap-2">
        <input
          type="checkbox"
          checked={!value}
          onChange={(e) => onChange(e.target.checked ? null : last)}
          aria-label={`${label}: cerrado`}
          className="h-5 w-5 accent-brand-red"
        />
        Cerrado
      </label>
    </div>
  );
}

function useSave() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  async function save(body: unknown, done: string) {
    setSaving(true);
    setMessage(null);
    try {
      await send("/api/admin/hours", "PATCH", body);
      setMessage({ ok: true, text: done });
      router.refresh();
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Ocurrió un error.",
      });
    } finally {
      setSaving(false);
    }
  }
  const notice: ReactNode = message && (
    <p
      role={message.ok ? "status" : "alert"}
      className={`mt-3 text-sm ${
        message.ok ? "text-green-400 light:text-green-700" : "text-brand-red"
      }`}
    >
      {message.text}
    </p>
  );
  return { saving, save, notice };
}

function SingleDay({
  storeIds,
  schedule,
  today,
}: {
  storeIds: StoreId[];
  schedule: Schedule;
  today: string;
}) {
  const [day, setDay] = useState(today);
  const [draft, setDraft] = useState<{ day: string; hours: DayHours } | null>(
    null
  );
  const { saving, save, notice } = useSave();
  const hours = draft?.day === day ? draft.hours : hoursOn(schedule, day);
  const name = day === today ? "Hoy" : formatDay(day);
  const changed = Object.keys(schedule.days)
    .filter((d) => d >= today)
    .sort();

  return (
    <section className="mt-6 rounded-2xl border border-brand-yellow/40 p-4">
      <h2 className="font-display text-lg font-bold text-brand-cream">
        Cambiar un solo día
      </h2>
      <p className="mt-1 text-sm text-brand-cream/60">
        Si hoy abren más tarde, o para un feriado. El resto no cambia.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(
            { storeIds, day, hours },
            `Listo, ${name.toLowerCase()}: ${formatHours(hours)}.`
          );
        }}
      >
        <label className="mt-3 flex items-center gap-3 text-sm text-brand-cream/80">
          Día
          <input
            type="date"
            required
            min={today}
            value={day}
            onChange={(e) => e.target.value && setDay(e.target.value)}
            className={timeClass}
          />
          <strong className="first-letter:uppercase">
            {day === today ? "hoy" : formatDay(day)}
          </strong>
        </label>
        <div className="mt-3">
          <HoursFields
            key={day}
            label="Ese día"
            value={hours}
            onChange={(next) => setDraft({ day, hours: next })}
          />
        </div>
        <button type="submit" disabled={saving} className={saveClass}>
          {saving ? "Guardando..." : "Guardar ese día"}
        </button>
      </form>
      {notice}
      {changed.length > 0 && (
        <ul className="mt-4 divide-y divide-brand-yellow/10 border-t border-brand-yellow/10 text-sm">
          {changed.map((d) => (
            <li
              key={d}
              className="flex items-center justify-between gap-3 py-2 text-brand-cream"
            >
              <span className="first-letter:uppercase">
                {d === today ? "hoy" : formatDay(d)}:{" "}
                {formatHours(schedule.days[d])}
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setDraft(null);
                  save(
                    { storeIds, day: d, usual: true },
                    "Volvió al horario de siempre."
                  );
                }}
                className="shrink-0 font-semibold text-brand-yellow hover:underline"
              >
                Volver al de siempre
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Week({
  storeIds,
  schedule,
}: {
  storeIds: StoreId[];
  schedule: Schedule;
}) {
  const [week, setWeek] = useState(schedule.week);
  const { saving, save, notice } = useSave();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save({ storeIds, week }, "Listo, quedó guardado.");
      }}
      className="mt-6 rounded-2xl border border-brand-yellow/15 p-4"
    >
      <h2 className="font-display text-lg font-bold text-brand-cream">
        Horario de siempre
      </h2>
      <p className="mt-1 text-sm text-brand-cream/60">
        Si cierran después de medianoche, poné la hora de la madrugada.
      </p>
      <ul className="mt-2 divide-y divide-brand-yellow/10">
        {MONDAY_FIRST.map((weekday) => (
          <li key={weekday} className="py-3">
            <p className="mb-2 font-semibold text-brand-cream first-letter:uppercase">
              {weekdayName(weekday)}
            </p>
            <HoursFields
              label={weekdayName(weekday)}
              value={week[weekday]}
              onChange={(next) =>
                setWeek((w) => w.map((h, i) => (i === weekday ? next : h)))
              }
            />
          </li>
        ))}
      </ul>
      <button type="submit" disabled={saving} className={saveClass}>
        {saving ? "Guardando..." : "Guardar horario de siempre"}
      </button>
      {notice}
    </form>
  );
}

export default function HoursManager({
  schedules,
  today,
}: {
  schedules: Schedules;
  today: string;
}) {
  const same = groupStores(schedules).length === 1;
  const [scope, setScope] = useState<StoreId | "todos">(
    same ? "todos" : stores[0].id
  );
  const storeIds = scope === "todos" ? stores.map((s) => s.id) : [scope];
  const schedule = schedules[storeIds[0]];

  return (
    <>
      <div
        role="radiogroup"
        aria-label="Local"
        className="mt-5 flex flex-wrap gap-2"
      >
        {(["todos", ...stores.map((s) => s.id)] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={scope === value}
            onClick={() => setScope(value)}
            className={`rounded-full border px-4 py-2 text-sm font-bold ${
              scope === value
                ? "border-brand-yellow bg-brand-yellow text-brand-ink"
                : "border-brand-yellow/30 text-brand-cream"
            }`}
          >
            {value === "todos" ? "Los dos locales" : storeAddress(value)}
          </button>
        ))}
      </div>
      {scope === "todos" && !same && (
        <p className="mt-3 text-sm text-brand-yellow">
          Ahora tienen horarios distintos. Se muestra el de{" "}
          {storeAddress(storeIds[0])}: lo que guardes queda en los dos.
        </p>
      )}
      <SingleDay
        key={`dia-${scope}`}
        storeIds={storeIds}
        schedule={schedule}
        today={today}
      />
      <Week key={`semana-${scope}`} storeIds={storeIds} schedule={schedule} />
    </>
  );
}
