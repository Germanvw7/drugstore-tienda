"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import ProductImage from "@/components/ProductImage";
import { shrinkPhoto, uploadPhoto } from "@/lib/upload-photo";
import { Product } from "@/types";

/** Miniatura del listado: al tocarla se saca o se elige la foto. */
export default function QuickPhotoButton({
  product,
  onError,
}: {
  product: Product;
  onError: (message: string | null) => void;
}) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    onError(null);
    try {
      await uploadPhoto(product.id, await shrinkPhoto(file));
      router.refresh();
    } catch (err) {
      onError(
        `${product.name}: ${err instanceof Error ? err.message : "no se pudo subir la foto."}`
      );
    } finally {
      input.value = ""; // permite volver a elegir la misma foto
      setUploading(false);
    }
  }

  return (
    <label className="flex w-14 shrink-0 cursor-pointer flex-col items-center gap-1 rounded-lg focus-within:outline-2 focus-within:outline-brand-yellow">
      <ProductImage
        product={product}
        className={`h-14 w-14 rounded-lg text-2xl ${uploading ? "opacity-40" : ""}`}
      />
      <span className="whitespace-nowrap text-[11px] font-semibold text-brand-yellow">
        {uploading ? "Subiendo…" : product.image ? "Cambiar" : "+ Foto"}
      </span>
      <input
        type="file"
        accept="image/*"
        aria-label={`Foto de ${product.name}`}
        disabled={uploading}
        onChange={handleFile}
        className="sr-only"
      />
    </label>
  );
}
