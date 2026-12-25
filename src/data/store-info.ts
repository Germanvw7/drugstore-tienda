export const storeInfo = {
  name: "Drugstore",
  tagline: "La Esquina Más Dulce",
  phone: "2974201813",
  whatsappNumber: "5492974201813", // formato internacional para wa.me
  // Horario de arranque, de domingo a sábado. Se cambia desde /admin/horarios.
  usualWeek: [
    { open: "10:00", close: "23:00" },
    { open: "10:00", close: "00:00" },
    { open: "10:00", close: "00:00" },
    { open: "10:00", close: "00:00" },
    { open: "10:00", close: "00:00" },
    { open: "10:00", close: "01:00" },
    { open: "10:00", close: "01:00" },
  ],
  instagram: "https://instagram.com/drugstore.pd",
  // Hora en que arranca la jornada para los totales de ventas del panel. A las
  // 6 ya cerró la noche anterior, así una venta de la 1 cuenta para ese día.
  dayStartsAtHour: 6,
  // Envíos de arranque, con valores de ejemplo. Se cambian desde /admin/envios.
  usualDelivery: {
    enabled: true,
    fee: 1500,
    freeFrom: 20000,
    minTotal: 0,
    zones: [],
  },
};
