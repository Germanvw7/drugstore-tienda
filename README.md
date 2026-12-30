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
sección de configuración más abajo). Es solo para los dueños. También se
entra con "Acceso del local", en el menú y al pie de la tienda; con la sesión
abierta, la tienda muestra arriba los atajos al panel. Control de
stock y Ventas se manejan por local, con un selector arriba. Desde ahí podés:

- **Control de stock**: todo el stock menos los descartables, en una pestaña con
  Productos, Vencimientos, Encargos, Proveedores y lo que piden y no hay. Los
  productos se ven por rubro. Cada uno se cuenta por unidad o por caja. En cada producto podés
  contar, cargar un ingreso, poner un mínimo y ver el historial. Un producto
  "sin contar" no es lo mismo que cero: no avisa ni frena ventas. Cuando queda
  menos del mínimo aparece un aviso en todo el panel.
- **Descartables**: lo mismo que Control de stock, aparte y solo con bolsas, cajas de
  pizza y demás descartables. Un encargo que mezcla rubros se recibe desde
  Control de stock.
- **Ventas**: ventas del mostrador, con precio mayorista automático y totales
  del día por sección. Anular una venta devuelve el stock. La jornada arranca a
  la hora de `dayStartsAtHour` en `src/data/store-info.ts`.
- **Caja** (dentro de Ventas): lo que entró por cada medio de pago y el cierre
  del efectivo: cambio inicial, lo que se sacó y lo contado. Un pedido de la
  página entra a la caja el día en que se cobra.
- **Reportes** (dentro de Ventas): por semana o mes, por local, comparado con el
  período anterior; lo que más dejó y lo que no se vende hace 30 días.
- **Bajas**: en Stock, "Baja" descuenta lo vencido, roto o perdido y guarda el
  motivo en el historial.
- **Pases**: en Stock, "Pasar" manda mercadería al otro local, por unidad o por
  caja. Sale de uno y entra en el otro en el mismo momento.
- **Encargos** (en Control de stock): pedidos a proveedores, por unidad o por
  caja. Se suman al stock cuando se reciben, con vencimiento opcional. En
  **Proveedores** va el teléfono y qué trae cada uno; con eso, un botón abre
  WhatsApp con el encargo escrito.
- **Costos**: se cargan en "Cambiar precios" y solo se ven en el panel. Cada
  venta guarda el costo de ese día, y Reportes muestra la ganancia.
- **Vencimientos** (en Stock): la fecha se pone al cargar mercadería o a mano.
  Desde 15 días antes aparece un aviso con el nombre del producto en todo el
  panel, y uno solo en el celular de los dueños.
- **Copia de seguridad** (en Hoy): un archivo con productos, stock, ventas,
  pedidos y encargos, sin fotos ni claves, y una planilla de productos. La copia
  se vuelve a cargar con `scripts/restaurar-copia.mjs`.
- **Lo que piden y no hay** (en Stock): clientes que dejaron el teléfono en un
  producto agotado, con un botón para avisarles cuando vuelve.
- **Productos**: cargar, editar, ocultar (sin borrar) o eliminar productos,
  marcar cuáles aparecen destacados en el Inicio, y marcar cuáles están en
  **oferta** (con un precio anterior opcional para mostrar el descuento
  tachado). Los cambios se ven al instante en la tienda — no hace falta
  tocar código ni redeployar.
- **Horarios**: el de todas las semanas y el de un día puntual (hoy, un feriado),
  por local o para los dos. La tienda muestra si cada local está abierto; con el
  local cerrado se puede pedir igual y avisa cuándo abre.
- **Accesos**: los empleados y una clave para cada dueño. Quitar un acceso
  cierra sus sesiones en el momento. `ADMIN_PASSWORD` sigue entrando siempre.
- **Código de barras**: “Escanear” abre la cámara en Stock, Ventas, la carga de
  mercadería y el formulario de producto. Un código nuevo se asigna en el
  momento. La cámara solo funciona con https (o en `localhost`).
- **Visitas** (dentro de Ventas): cuánta gente entra, hasta qué paso llega y qué
  busca sin encontrar. Son cuentas por día, sin datos de quién fue.
- **Envíos**: si se hacen o no, cuánto cuestan, desde cuánto son gratis, compra
  mínima y barrios con su precio. Con barrios cargados solo se envía a esos.
- **Arrepentimientos** (dentro de Pedidos): los clientes que usaron el botón de
  arrepentimiento, con su código. El pedido no se cancela solo.
- **Ofertas**: 3x2, 2x1 o un porcentaje de descuento en los productos que se
  elijan; se prenden y apagan cuando haga falta, y pueden tener fecha de inicio
  y de fin. Valen en la página y en el
  mostrador. Si además hay precio mayorista, se cobra lo más barato de los dos.
- **Cupones** (dentro de Ofertas): un código con porcentaje o pesos, compra
  mínima, fecha y cantidad de usos. Cada teléfono lo usa una vez, y no se suma
  con ofertas ni con el mayorista. Solo valen en la página.
- **Carteles** (dentro de Ofertas): avisos con foto para el inicio de la tienda.
- **Cambiar precios** (en Productos): muestra todos los precios juntos para
  escribir los nuevos o sumar un porcentaje por categoría, y se guardan de una.
- **Alcohol**: los productos marcados "Tiene alcohol (+18)" piden al cliente
  confirmar que es mayor, y al empleado, que pida el DNI al entregar.
- **Hoy**: pedidos por entregar, vendido en cada local (mostrador y página),
  qué reponer y qué plata hay que devolver.
- **Pedidos**: ver todos los pedidos que van entrando, con los datos del
  cliente y el detalle de la compra, y actualizar el estado de preparación
  (Nuevo → En preparación → Listo → Entregado) y el estado de pago
  (marcar como pagado cuando cobrás en efectivo o por transferencia). El
  pedido descuenta stock al entrar y lo devuelve si se cancela. Reintegrar un
  producto no mueve el stock.
- **Reintegros de Mercado Pago**: si al preparar el pedido falta un
  producto y el cliente eligió "no reemplazar" o "consultar" al hacer el
  pedido, desde el detalle del pedido podés tocar "Sin stock: reintegrar"
  en ese producto — la tienda le devuelve automáticamente esa parte del
  pago al cliente a través de la API de Mercado Pago, sin tocar el resto
  del pedido. Ver la sección de reintegros más abajo para los requisitos.

## Acceso para empleados

En `/admin/empleados` se crea cada empleado con su nombre, su local y una
clave. Entra por `/equipo` y solo puede:

- **Armar los pedidos de su local**: tilda lo que va poniendo, marca lo que
  falta (se descuenta solo del total, salvo que ya esté pago) o reemplaza, y pasa el pedido a listo y a entregado. No puede cancelar ni
  reintegrar.
- **Repartir los envíos**: en “Reparto” ve la dirección con el mapa, el teléfono
  y cuánto cobrar. Al salir, el pedido pasa a “En camino” y el cliente lo ve.
- **Imprimir un pedido**, también desde el panel de los dueños.
- **Cargar la mercadería que llega**, por unidad o por caja. El historial de
  stock guarda quién hizo cada carga.
- **Recibir un aviso en el celular** cuando entra un pedido de su local. Se
  activa con un botón en Pedidos y necesita que la tienda esté publicada con
  HTTPS. Los pedidos de Mercado Pago avisan al confirmarse el pago.

No ve cantidades de stock, ventas, encargos ni precios de cada producto.
Quitarle el acceso o cambiarle la clave cierra sus sesiones abiertas.

Los dueños tienen un botón de avisos en “Hoy”: les avisa de los pedidos de los dos
locales y, una vez por producto, de lo que baja de su mínimo. Salir del panel
o cambiar la clave corta los avisos.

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

**"Lo más vendido"** aparece solo en el Inicio cuando hay al menos 4 productos
con 3 ventas o más en el último mes, contando mostrador y página. El carrito
ofrece **"¿Le sumás algo?"** con lo que otros llevaron junto; hasta que haya
ventas suficientes usa categorías que suelen ir juntas. Nunca ofrece alcohol.
Ambos se recalculan cada 10 minutos.

**Favoritos** (`/favoritos`): el cliente marca productos con el corazón y quedan
guardados en su teléfono, sin cuenta.

El link "🔥 Ofertas" está siempre visible en el header (en rojo) y en el
menú de categorías, tanto en desktop como en mobile.

El catálogo con el que arranca la tienda (en
[`src/data/seed-products.ts`](src/data/seed-products.ts)) se carga una sola
vez, la primera vez que corre la app, directo a la base de datos. Después de
eso, todo se administra desde `/admin`. Los productos sin precio quedan
ocultos en la tienda hasta que se les carga uno.

## Configurar variables de entorno

1. Copiá `.env.local.example` a `.env.local`.
2. Elegí una contraseña para `ADMIN_PASSWORD` (la que vas a usar para entrar
   a `/admin`).
3. Opcional: configurá Mercado Pago (ver abajo).

Los datos del negocio (nombre, teléfono, dirección, horarios de
arranque) están en [`src/data/store-info.ts`](src/data/store-info.ts) — esos sí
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

Un pedido de Mercado Pago tiene 30 minutos para pagarse. Si nadie lo paga, se
cancela solo y la mercadería vuelve al stock. La revisión corre cuando alguien
usa la tienda o el panel.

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

## Los dos locales

Están en [`src/data/stores.ts`](src/data/stores.ts). El cliente elige por
dirección a cuál le compra. Se puede cambiar la dirección, pero no el `id`:
es lo que relaciona el stock, las ventas y los pedidos con cada local.

## Instalar en el celular

La tienda y el panel se instalan como dos aplicaciones distintas: se abre la
página (o `/admin`) y se elige "Agregar a pantalla de inicio" en el navegador.

## Datos

En tu computadora, todo se guarda en `data/orders.db` (SQLite). Publicada, la
tienda usa [Turso](https://turso.tech), que es compatible: alcanza con definir
`TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`. Las tablas y el catálogo inicial se
crean solos la primera vez. Los cambios de tablas van en
[`src/lib/schema.ts`](src/lib/schema.ts), subiendo `SCHEMA_VERSION`.

## Publicar la tienda

En [Vercel](https://vercel.com): conectá el repositorio y cargá las variables
`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `ADMIN_PASSWORD`,
`ADMIN_SESSION_SECRET`, `NEXT_PUBLIC_BASE_URL` y, si cobrás con Mercado Pago,
`MP_ACCESS_TOKEN`. Vercel no conserva archivos entre despliegues, así que sin
las variables de Turso la tienda muestra un error en vez de perder datos.

## Pendiente / ideas para más adelante

- Fotos reales de los productos (hoy se muestra un ícono por categoría).
- Facturación electrónica (AFIP), si en algún momento la necesitás.
