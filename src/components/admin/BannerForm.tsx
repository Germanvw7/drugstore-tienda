"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { shrinkPhoto, uploadPhoto } from "@/lib/upload-photo";
import { Banner } from "@/types";

const PHOTO_SIDE = 1200;
const inputClass =
  "mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none";
const labelClass = "block text-sm font-semibold text-brand-cream/80";

export default function BannerForm({
  banner,
  links,
  onDone,
}: {
  banner?: Banner;
  links: { href: string; label: string }[];
  onDone: () => void;
}) {
  const router = useRouter();
  // Si falla la foto, al reintentar no se crea otro cartel.
  const [id, setId] = useState(banner?.id);
  const [title, setTitle] = useState(banner?.title ?? "");
  const [text, setText] = useState(banner?.text ?? "");
  const [link, setLink] = useState(banner?.link ?? "");
  const [startsOn, setStartsOn] = useState(banner?.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(banner?.endsOn ?? "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const image = photo && (await shrinkPhoto(photo, PHOTO_SIDE));
      const res = await fetch(`/api/admin/banners${id ? `/${id}` : ""}`, {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          text: text || undefined,
          link: link || undefined,
          startsOn: startsOn || undefined,
          endsOn: endsOn || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "No se pudo guardar.");
      setId(data.id);
      if (image) await uploadPhoto(data.id, image, "banners");
      router.refresh();
      onDone();
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "No hay conexión. Probá de nuevo."
          : (err as Error).message
      );
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={save}
      className="mt-5 flex flex-col gap-4 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5"
    >
      <label className={labelClass}>
        Título
        <input
          required
          maxLength={60}
          placeholder="3x2 en alfajores"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={`${inputClass} placeholder:text-brand-cream/40`}
        />
      </label>
      <label className={labelClass}>
        Texto (opcional)
        <textarea
          rows={2}
          maxLength={140}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        {banner?.image ? "Cambiar la foto" : "Foto (opcional)"}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
          className="mt-1 block w-full text-sm text-brand-cream/80 file:mr-3 file:rounded-full file:border-0 file:bg-brand-yellow file:px-4 file:py-2 file:font-bold file:text-brand-ink"
        />
        <span className="mt-1 block text-xs font-normal text-brand-cream/60">
          Los bordes se recortan: dejá lo importante en el centro.
        </span>
      </label>
      <label className={labelClass}>
        Al tocarlo abre
        <select
          value={link}
          onChange={(e) => setLink(e.target.value)}
          className={inputClass}
        >
          <option value="">Nada</option>
          {links.map((l) => (
            <option key={l.href} value={l.href}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Desde (opcional)
          <input
            type="date"
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
            className={`${inputClass} scheme-dark light:scheme-light`}
          />
        </label>
        <label className={labelClass}>
          Hasta (opcional, ese día incluido)
          <input
            type="date"
            min={startsOn}
            value={endsOn}
            onChange={(e) => setEndsOn(e.target.value)}
            className={`${inputClass} scheme-dark light:scheme-light`}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-sm text-brand-red">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-40"
        >
          {saving ? "Guardando..." : "Guardar cartel"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="px-3 text-sm font-semibold text-brand-cream/70"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
