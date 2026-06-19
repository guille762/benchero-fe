/**
 * Limpia un número de teléfono (elimina todo lo que no sea dígito)
 * y construye un link wa.me con mensaje pre-cargado.
 */
export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleaned = phone.replace(/\D/g, '')
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`
}

/** Mensaje predeterminado para contactar un cliente desde la sección Clientes. */
export const WA_MSG_CLIENTES = 'Hola, nos contactamos desde Benchero.'

/**
 * Mensaje para invitar a un jugador extra a una reserva.
 * @param fecha  "YYYY-MM-DD"
 * @param inicio "HH:MM:SS" o "HH:MM"
 * @param fin    "HH:MM:SS" o "HH:MM"
 */
export function waMsgReserva(fecha: string, inicio: string, fin: string): string {
  return (
    `Hola! Nos contactamos para consultarte si querés jugar en la reserva ` +
    `del ${fecha} de ${inicio.slice(0, 5)} a ${fin.slice(0, 5)}.`
  )
}
