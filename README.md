# Drugstore — Tienda online

Tienda para venta minorista y mayorista (kiosco, almacén, bebidas, comida,
limpieza, descartables). Catálogo con precios mayoristas automáticos por
cantidad, carrito, checkout propio con retiro en el local o envío a
domicilio, pago con Mercado Pago/transferencia/efectivo, y un panel de
administración para cargar productos y ver pedidos sin tocar código.

## Poner en marcha

```bash
npm install
npm run dev
```

Abrí http://localhost:3000

## Panel de administración

Entrá a **`/admin`** con la contraseña que definas en `ADMIN_PASSWORD` (ver
sección de configuración más abajo). Desde ahí podés:

- **Productos**: cargar, editar, ocultar (sin borrar) o eliminar productos,
  marcar cuáles aparecen destacados en el Inicio, y marcar cuáles están en
  **oferta** (con un precio anterior opcional para mostrar el descuento
  tachado). Los cambios se ven al instante en la tienda — no hace falta
  tocar código ni redeployar.
- **Pedidos**: ver todos los pedidos que van entrando, con los datos del
  cliente y el detalle de la compra, y actualizar el estado de preparación
  (Nuevo → En preparación → Listo → Entregado) y el estado de pago
  (marcar como pagado cuando cobrás en efectivo o por transferencia).
- **Reintegros de Mercado Pago**: si al preparar el pedido falta un
  producto y el cliente eligió "no reemplazar" o "consultar" al hacer el
  pedido, desde el detalle del pedido podés tocar "Sin stock: reintegrar"
  en ese producto — la tienda le devuelve automáticamente esa parte del
  pago al cliente a través de la API de Mercado Pago, sin tocar el resto
  del pedido. Ver la sección de reintegros más abajo para los requisitos.

## Menú de categorías y Ofertas

En el header de la tienda (desktop), el botón **"Categorías"** abre un menú
desplegable con todas las categorías a la izquierda y, al pasar el mouse por
una, los productos de esa categoría a la derecha — igual que en los
supermercados grandes tipo Carrefour, pero armado automáticamente con tu
catálogo real. En mobile se simplifica a una lista con chips de categoría.

Los productos marcados como **oferta** desde `/admin/productos` aparecen:
- En **`/ofertas`**, una página propia con todo lo que está en descuento.
- En un bloque destacado **"🔥 Ofertas"** en el Inicio (los primeros 6).
- Con un cartel de "-X% OFF" y el precio anterior tachado en la tarjeta del
  producto, si cargaste un precio anterior.

El link "🔥 Ofertas" está siempre visible en el header (en rojo) y en el
menú de categorías, tanto en desktop como en mobile.

El catálogo con el que arranca la tienda (en
[`src/data/seed-products.ts`](src/data/seed-products.ts)) se carga una sola
vez, la primera vez que corre la app, directo a la base de datos. Después de
eso, todo se administra desde `/admin` — editar ese archivo ya no tiene
efecto.

## Configurar variables de entorno

1. Copiá `.env.local.example` a `.env.local`.
2. Elegí una contraseña para `ADMIN_PASSWORD` (la que vas a usar para entrar
   a `/admin`).
3. Opcional: configurá Mercado Pago (ver abajo).

Los datos del negocio (nombre, teléfono, dirección, horarios, costo de
envío) están en [`src/data/store-info.ts`](src/data/store-info.ts) — esos sí
se editan a mano en el código.

## Configurar Mercado Pago

1. Entrá a tu panel de Mercado Pago Developers y sacá tu **Access Token** de
   producción (o de prueba mientras testeás): https://www.mercadopago.com.ar/developers/panel
2. Pegalo en `MP_ACCESS_TOKEN` dentro de `.env.local`.
3. Cuando publiques la tienda, actualizá `NEXT_PUBLIC_BASE_URL` con el
   dominio real (Mercado Pago lo necesita para redirigir de vuelta y avisar
   cuando se acredita un pago).

Si no configurás Mercado Pago, la tienda funciona igual: el cliente puede
elegir pagar en efectivo o por transferencia al confirmar el pedido, y vos
lo marcás como pagado desde `/admin` cuando cobres.

## Faltantes de stock y reintegros con Mercado Pago

Con Mercado Pago, el cliente paga el pedido completo al confirmarlo, antes
de que lo prepares. Si al armarlo falta un producto:

- Si el cliente eligió **"reemplazar a criterio del local"**, lo cambiás por
  otro y no hace falta tocar nada en la plata.
- Si eligió **"no reemplazar"** o **"consultarme"** (y después de consultarle
  deciden sacarlo), abrí el pedido en `/admin/pedidos/[id]` y tocá
  **"Sin stock: reintegrar"** al lado de ese producto. La tienda le devuelve
  automáticamente el importe de esa línea al cliente contra la misma tarjeta
  o medio con el que pagó, sin afectar el resto del pedido. El pedido queda
  con el detalle de qué se reintegró y por cuánto, y si se reintegra todo,
  pasa solo a "Reintegrado".

**Para que el reintegro automático funcione hace falta que la tienda sepa el
`payment_id` real de Mercado Pago de ese pedido**, que se obtiene de dos
formas (funciona con cualquiera de las dos, no hace falta configurar ambas):

1. **Webhook** (recomendado, más confiable): configurá en tu cuenta de
   Mercado Pago la notificación a `https://tu-dominio.com/api/mercadopago/webhook`.
   Esto solo funciona con un dominio público (HTTPS) — Mercado Pago no puede
   llamar a `localhost`.
2. **Redirección de vuelta**: si no configuraste el webhook, la tienda igual
   guarda el `payment_id` cuando el cliente vuelve del pago a la página de
   confirmación de su pedido. Sirve como respaldo, pero si el cliente cierra
   la pestaña antes de volver, no queda guardado.

Si un pedido pagado con Mercado Pago no tiene ese `payment_id` guardado
(por ejemplo, pedidos de antes de configurar esto), el panel te avisa y en
ese caso el reintegro hay que hacerlo a mano desde tu cuenta de Mercado
Pago — la app no puede hacerlo por vos sin ese dato.

> **Facturación**: esto es solo el pago — la tienda no emite factura (A/B/C)
> de ningún tipo. Mercado Pago le da al cliente un comprobante de pago
> dentro de su app, pero no es una factura fiscal. Si en algún momento
> necesitás facturación electrónica (AFIP), es una integración aparte.

## Datos

Todo (productos y pedidos) se guarda en una base local de archivo único:
`data/orders.db` (SQLite). Conviene incluirla en el backup del servidor
donde publiques la tienda.

## Publicar la tienda

Este proyecto es un sitio Next.js estándar. Se puede publicar gratis en
[Vercel](https://vercel.com) (el mismo equipo que hace Next.js): conectás el
repositorio y cargás las variables de entorno (`MP_ACCESS_TOKEN`,
`NEXT_PUBLIC_BASE_URL`, `ADMIN_PASSWORD`) desde el panel del proyecto.

> Nota: Vercel no tiene disco persistente entre despliegues, así que la base
> SQLite (`data/orders.db`) no sobrevive a un redeploy ahí. Para producción
> real conviene un hosting con disco persistente (una VM, un droplet, un
> contenedor con volumen) o migrar a una base alojada (Turso, Postgres,
> etc.) más adelante. Para probar y mostrar la tienda, Vercel anda bien.

## Pendiente / ideas para más adelante

- Fotos reales de los productos (hoy se muestra un ícono por categoría).
- Cálculo de envío por zona en vez de tarifa fija.
- Base de datos alojada (en vez de SQLite local) si se publica en un
  hosting sin disco persistente.
- Facturación electrónica (AFIP), si en algún momento la necesitás.
