import Image from "next/image";
import { categories } from "@/data/categories";
import { Product } from "@/types";

/** La foto del producto o, si todavía no tiene, el dibujo de su categoría. */
export default function ProductImage({
  product,
  className = "",
}: {
  product: Product;
  className?: string;
}) {
  const category = categories.find((c) => c.slug === product.category);

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ backgroundColor: category?.tint ?? "#f3ecdc" }}
    >
      {product.image ? (
        // Ya se sube achicada: no hace falta que el servidor la procese.
        <Image
          src={product.image}
          alt=""
          fill
          unoptimized
          className="object-cover"
        />
      ) : (
        <span aria-hidden="true">{category?.emoji ?? "🛍️"}</span>
      )}
    </div>
  );
}
