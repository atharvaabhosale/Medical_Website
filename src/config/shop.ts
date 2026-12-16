/**
 * Shop information used across the website.
 * Edit this file to change contact details. No contact detail is hardcoded in components.
 */
export interface OpeningHours {
  label: string;
  value: string;
}

export interface ShopInfo {
  /** Full shop name, used in titles and labels. */
  name: string;
  /** First line of the logo text. */
  namePrimary: string;
  /** Second line of the logo text. */
  nameSecondary: string;
  tagline: string;
  /** Phone number in display format. */
  phoneDisplay: string;
  /** Phone number in dial format (E.164, no spaces). */
  phone: string;
  /** WhatsApp number with country code, digits only. */
  whatsappNumber: string;
  /** Default message shown in WhatsApp chat. */
  whatsappMessage: string;
  email: string;
  /** Weekly holiday shown on the Contact page. Edit if the shop has a fixed weekly holiday. */
  weeklyHoliday: string;
  address: {
    street: string;
    locality: string;
    city: string;
    postalCode: string;
  };
  hours: OpeningHours[];
}

export const shop: ShopInfo = {
  name: 'Neighbourhood Pharmacy',
  namePrimary: 'Neighbourhood',
  nameSecondary: 'Pharmacy',
  tagline: 'Everyday medicines and care products, easy to find.',
  phoneDisplay: '+91 98765 43210',
  phone: '+919876543210',
  whatsappNumber: '919876543210',
  whatsappMessage: 'Hello! I have a question about a product from your catalogue.',
  email: 'care@neighbourhoodpharmacy.example',
  weeklyHoliday: 'No fixed weekly holiday',
  address: {
    street: '12 Market Road',
    locality: 'Green Park',
    city: 'Pune',
    postalCode: '411001',
  },
  hours: [
    { label: 'Mon – Sat', value: '9:00 – 20:00' },
    { label: 'Sunday', value: '10:00 – 14:00' },
  ],
};

/** Build a WhatsApp chat link from a number and message. */
export function getWhatsAppLink(
  number: string = shop.whatsappNumber,
  message: string = shop.whatsappMessage,
): string {
  const digits = number.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Build a phone call link. */
export function getTelLink(phone: string = shop.phone): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/** Build an email link. */
export function getMailLink(email: string = shop.email): string {
  return `mailto:${email}`;
}

/** Full shop address on one line. */
export function getFormattedAddress(): string {
  const { street, locality, city, postalCode } = shop.address;
  return `${street}, ${locality}, ${city} ${postalCode}`;
}

/**
 * External Google Maps search link for the shop address.
 * This is a normal link. It needs no API key and no paid maps integration.
 */
export function getMapsLink(query: string = getFormattedAddress()): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
