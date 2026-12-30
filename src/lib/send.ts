/** Manda datos a la API y convierte una respuesta de error en un Error. */
export async function send(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown
): Promise<void> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new Error("No hay conexión. Probá de nuevo.");
  });
  if (res.ok) return;
  const data = await res.json().catch(() => null);
  throw new Error(data?.error ?? "No se pudo guardar.");
}
