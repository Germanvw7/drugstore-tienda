import { categories } from "@/data/categories";
import { Product } from "@/types";

/** Sin mayúsculas ni acentos: "almacen" encuentra "Almacén". */
export function searchable(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Si están todas las palabras buscadas, en cualquier orden. */
export function matchesSearch(text: string, search: string): boolean {
  const target = searchable(text);
  return searchable(search)
    .split(/\s+/)
    .every((word) => target.includes(word));
}

/** Si se pasa de una palabra a la otra con hasta `max` letras de diferencia. */
function isClose(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[b.length] <= max;
}

/** Como matchesSearch, pero perdona alguna letra: "detergnte". */
function almostMatches(text: string, search: string): boolean {
  const words = searchable(text).split(/[^a-z0-9]+/);
  return searchable(search)
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => {
      if (term.length < 4) return words.some((w) => w.startsWith(term));
      const max = term.length < 8 ? 1 : 2;
      return words.some(
        (w) =>
          isClose(term, w, max) ||
          // La palabra a medio escribir: "chocolt" por "chocolates".
          (term.length > 4 && isClose(term, w.slice(0, term.length), max))
      );
    });
}

/**
 * Busca en nombre, descripción y categoría, con los que lo tienen en el nombre
 * primero. Si no hay ninguno, prueba perdonando errores de tipeo.
 */
export function searchProducts(products: Product[], search: string): Product[] {
  if (!search.trim()) return products;
  const everything = (p: Product) =>
    `${p.name} ${p.description} ${
      categories.find((c) => c.slug === p.category)?.name ?? ""
    }`;
  const byName = products.filter((p) => matchesSearch(p.name, search));
  const elsewhere = products.filter(
    (p) => !byName.includes(p) && matchesSearch(everything(p), search)
  );
  const found = [...byName, ...elsewhere];
  return found.length > 0
    ? found
    : products.filter((p) => almostMatches(everything(p), search));
}
