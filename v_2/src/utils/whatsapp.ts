/** Número en formato internacional, sin símbolos. Los números locales se toman como de Ecuador (593). */
const internationalPhone = (phone: string) =>
  phone
    .replace(/\D/g, '')
    .replace(/^00/, '')
    .replace(/^(593)?0/, '593')
    .replace(/^(?=9\d{8}$)/, '593')

/** Abre un borrador de WhatsApp para ese número; no envía nada. */
export const whatsappLink = (phone: string, message: string) =>
  `https://wa.me/${internationalPhone(phone)}?text=${encodeURIComponent(message)}`
