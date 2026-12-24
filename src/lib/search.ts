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
