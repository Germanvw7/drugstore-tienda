export const storeInfo = {
  name: "Drugstore",
  tagline: "La Esquina Más Dulce",
  phone: "2974201813",
  whatsappNumber: "5492974201813", // formato internacional para wa.me
  // TODO: completar si el horario de Viernes/Sábados difiere del resto.
  schedule: [
    { days: "Lunes a Jueves", hours: "10:00 a 02:00 hs" },
    { days: "Domingos", hours: "18:00 a 01:00 hs" },
  ],
  instagram: "https://instagram.com/drugstore.pd",
  // Hora en que arranca la jornada para los totales de ventas del panel. A las
  // 6 ya cerró la noche anterior, así una venta de la 1 cuenta para ese día.
  dayStartsAtHour: 6,
  // Placeholders: ajustar al costo de envío real del local.
  deliveryFee: 1500,
  freeDeliveryFrom: 20000,
};
