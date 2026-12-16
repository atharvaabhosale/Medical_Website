/**
 * Homepage content. Edit this file to change the text or the visual.
 * No medical claims are stored here. Keep the text factual.
 */
export interface HeroContent {
  eyebrow: string;
  headline: {
    /** Text before the green accent part of the headline. */
    before: string;
    /** Text in the green accent colour. */
    accent: string;
    /** Text after the green accent part (may be empty). */
    after: string;
  };
  description: string;
  search: {
    label: string;
    placeholder: string;
    buttonLabel: string;
  };
  actions: {
    browseLabel: string;
    browseTo: string;
    whatsappLabel: string;
  };
  visual: {
    /** Image in the public folder, starting with a slash. */
    src: string;
    alt: string;
  };
  floatingCard: {
    title: string;
    text: string;
  };
}

export interface CategorySectionContent {
  eyebrow: string;
  title: string;
  description: string;
  /** Link text at the bottom of each category card. */
  cardCta: string;
}

export const categorySectionContent: CategorySectionContent = {
  eyebrow: 'Shop by category',
  title: 'Browse the shelves',
  description: 'Pick a category to see the products we keep in the shop.',
  cardCta: 'View products',
};

export interface FeaturedProductsContent {
  eyebrow: string;
  title: string;
  description: string;
  /** Link to the full catalogue. */
  viewAllLabel: string;
  viewAllTo: string;
  /** Card labels. */
  viewDetailsLabel: string;
  enquiryLabel: string;
  /** Shown in the price slot when the price is hidden. */
  priceOnRequestLabel: string;
  /** Opening line of the WhatsApp enquiry message. */
  enquiryMessage: (productName: string, packSize: string) => string;
}

export const featuredProductsContent: FeaturedProductsContent = {
  eyebrow: 'Featured products',
  title: 'Popular picks from our shelves',
  description: 'A few products our customers ask for often. Check the price and stock before you visit.',
  viewAllLabel: 'View all products',
  viewAllTo: '/products',
  viewDetailsLabel: 'View details',
  enquiryLabel: 'Enquire',
  priceOnRequestLabel: 'Price on request',
  enquiryMessage: (productName, packSize) =>
    `Hello! I would like to ask about ${productName} (${packSize}) from your catalogue.`,
};

export interface ProductDetailContent {
  breadcrumbHomeLabel: string;
  breadcrumbProductsLabel: string;
  backToCatalogueLabel: string;
  brandLabel: string;
  genericNameLabel: string;
  packSizeLabel: string;
  categoryLabel: string;
  priceOnRequestLabel: string;
  /** Shown next to the stock badge. */
  availabilityNote: string;
  /** Shown when the product has no description. */
  descriptionFallback: string;
  enquiryHeading: string;
  enquiryText: string;
  /** Contact method for the enquiry button. Change to 'phone' to show a call button instead. */
  contactChannel: 'whatsapp' | 'phone';
  whatsappActionLabel: string;
  phoneActionLabel: string;
  /** Opening line of the enquiry message sent on WhatsApp. */
  enquiryMessage: (productName: string, packSize: string) => string;
  relatedTitle: string;
  relatedDescription: string;
  relatedViewAllLabel: string;
}

export const productDetailContent: ProductDetailContent = {
  breadcrumbHomeLabel: 'Home',
  breadcrumbProductsLabel: 'Products',
  backToCatalogueLabel: 'Back to catalogue',
  brandLabel: 'Brand',
  genericNameLabel: 'Generic name',
  packSizeLabel: 'Pack size',
  categoryLabel: 'Category',
  priceOnRequestLabel: 'Price on request',
  availabilityNote: 'Availability is indicative. Confirm with the shop before you visit.',
  descriptionFallback: 'No description is listed for this product. Ask the shop for details.',
  enquiryHeading: 'Ask about this product',
  enquiryText: 'Contact the shop to check availability or ask a question. This page does not take orders or payments.',
  contactChannel: 'whatsapp',
  whatsappActionLabel: 'Enquire on WhatsApp',
  phoneActionLabel: 'Call the shop',
  enquiryMessage: (productName, packSize) =>
    `Hello! I would like to ask about ${productName} (${packSize}) from your catalogue.`,
  relatedTitle: 'Related products',
  relatedDescription: 'More approved products from the same category.',
  relatedViewAllLabel: 'View category',
};

export interface AboutContent {
  eyebrow: string;
  title: string;
  description: string;
  intro: { heading: string; paragraphs: string[] };
  background: { heading: string; paragraphs: string[] };
  services: {
    heading: string;
    description: string;
    items: { title: string; text: string }[];
  };
  photos: {
    heading: string;
    description: string;
    /** Add shop photographs here. Leave the list empty to hide the section. */
    items: { src: string; alt: string }[];
  };
  hoursHeading: string;
  ownerAndCertificateHeading: string;
  /** Empty slot for the owner photo and details. Fill the fields when they are available. */
  owner: {
    heading: string;
    placeholder: string;
    photo: string;
    photoAlt: string;
    name: string;
    role: string;
    note: string;
  };
  /** Empty slot for the shop certificate or registration image. */
  certificate: {
    heading: string;
    placeholder: string;
    image: string;
    alt: string;
    title: string;
    note: string;
  };
  contactCta: { heading: string; text: string; label: string; to: string };
}

// Only facts from shop.ts (name, address, hours, contact channels) are used here.
// No history, awards or medical claims are added.
export const aboutContent: AboutContent = {
  eyebrow: 'About',
  title: 'About our shop',
  description: 'A neighbourhood medical shop in Green Park, Pune, with its products listed online.',
  intro: {
    heading: 'Who we are',
    paragraphs: [
      'Neighbourhood Pharmacy is a local medical shop on Market Road in Green Park, Pune.',
      'The shop keeps everyday medicines, vitamins and supplements, personal care products, baby care products, first aid items and home medical equipment.',
      'This website shows the products kept in the shop. You can check the pack size, category, price and indicative stock before you visit.',
    ],
  },
  background: {
    heading: 'Shop background',
    paragraphs: [
      'The shop is part of the local neighbourhood in Green Park, Pune.',
      'The catalogue on this website is updated from the shop inventory. Only approved products appear on the public pages.',
      'For product details or availability, contact the shop by phone or on WhatsApp during opening hours.',
    ],
  },
  services: {
    heading: 'Services and facilities',
    description: 'What the shop offers through this website and its contact channels.',
    items: [
      {
        title: 'Product catalogue',
        text: 'Browse approved products with pack size, category and price where shown.',
      },
      {
        title: 'Indicative stock status',
        text: 'See when a product is marked in stock, low stock or out of stock. Confirm before you visit.',
      },
      {
        title: 'WhatsApp enquiries',
        text: 'Send the shop a message about any product from its detail page.',
      },
      {
        title: 'Phone enquiries',
        text: 'Call the shop during opening hours for product questions.',
      },
    ],
  },
  photos: {
    heading: 'Shop photographs',
    description: 'Photographs of the shop will appear here when they are supplied.',
    // Add entries like { src: '/images/shop-front.jpg', alt: 'Shop front' }.
    items: [],
  },
  hoursHeading: 'Working hours',
  ownerAndCertificateHeading: 'Owner and certificate',
  owner: {
    heading: 'Owner',
    placeholder: 'Owner photo not added yet.',
    photo: '',
    photoAlt: '',
    name: '',
    role: '',
    note: '',
  },
  certificate: {
    heading: 'Certificate',
    placeholder: 'Certificate image not added yet.',
    image: '',
    alt: '',
    title: '',
    note: '',
  },
  contactCta: {
    heading: 'Have a question?',
    text: 'See the address, opening hours and contact numbers on the Contact page.',
    label: 'Go to Contact',
    to: '/contact',
  },
};

export interface ContactContent {
  eyebrow: string;
  title: string;
  description: string;
  addressHeading: string;
  mapsLabel: string;
  mapsNote: string;
  hoursHeading: string;
  weeklyHolidayLabel: string;
  contactHeading: string;
  phoneLabel: string;
  whatsappLabel: string;
  emailLabel: string;
  whatsappActionLabel: string;
  phoneActionLabel: string;
  emailActionLabel: string;
  note: string;
}

export const contactContent: ContactContent = {
  eyebrow: 'Contact',
  title: 'Contact the shop',
  description: 'Address, opening hours and phone number for Neighbourhood Pharmacy.',
  addressHeading: 'Address',
  mapsLabel: 'Open in Google Maps',
  mapsNote: 'The map opens in a new tab on the Google Maps website.',
  hoursHeading: 'Opening hours',
  weeklyHolidayLabel: 'Weekly holiday',
  contactHeading: 'Contact information',
  phoneLabel: 'Phone',
  whatsappLabel: 'WhatsApp',
  emailLabel: 'Email',
  phoneActionLabel: 'Call',
  whatsappActionLabel: 'Chat on WhatsApp',
  emailActionLabel: 'Send email',
  note: 'Product availability on this website is indicative. Confirm with the shop before you visit.',
};

export interface FooterContent {
  description: string;
  linksHeading: string;
  /** Link to the admin sign in page, shown after the public links. */
  adminLinkLabel: string;
  adminLinkTo: string;
  contactHeading: string;
  hoursHeading: string;
  whatsappLabel: string;
  copyrightNote: string;
  referenceNote: string;
}

export const footerContent: FooterContent = {
  description:
    'Your local pharmacy catalogue. Browse products by category and check what is in stock before you visit.',
  linksHeading: 'Explore',
  adminLinkLabel: 'Admin sign in',
  adminLinkTo: '/admin/login',
  contactHeading: 'Contact',
  hoursHeading: 'Opening hours',
  whatsappLabel: 'Chat on WhatsApp',
  copyrightNote: 'All rights reserved.',
  referenceNote: 'Product information is for reference only. Ask a pharmacist for advice.',
};

export const heroContent: HeroContent = {
  eyebrow: 'Neighbourhood pharmacy',
  headline: {
    before: 'Everyday medicines and care, ',
    accent: 'right around the corner.',
    after: '',
  },
  description:
    'Browse medicines, vitamins and personal care products at your local pharmacy. Check prices and stock before you visit the shop.',
  search: {
    label: 'Search the product catalogue',
    placeholder: 'Search medicines, vitamins, care products…',
    buttonLabel: 'Search',
  },
  actions: {
    browseLabel: 'Browse products',
    browseTo: '/products',
    whatsappLabel: 'Chat on WhatsApp',
  },
  visual: {
    src: '/images/hero-pharmacy.jpg',
    alt: 'Pharmacy shelves with neatly arranged medicine boxes and bottles, and a small green plant.',
  },
  floatingCard: {
    title: 'Need help finding a product?',
    text: 'Send us a message on WhatsApp. We reply during shop hours.',
  },
};
