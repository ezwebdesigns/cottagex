const SITE_URL = 'https://chaletexpress.com';

export function OrganizationSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Chalet Express',
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'socialmediacanada@gmail.com',
      contactType: 'customer support',
    },
    sameAs: [
      'https://facebook.com/chaletxpress',
      'https://instagram.com/chaletxpress',
      'https://tiktok.com/@chaletxpress',
      'https://x.com/chaletxpress',
      'https://youtube.com/chaletxpress',
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function WebSiteSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Chalet Express',
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/en/search/{search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

type Crumb = { name: string; url: string };

export function BreadcrumbSchema({ items }: { items: Crumb[] }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    name: items.map((item) => item.name).join(' > '),
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.url}`,
    })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function ArticleSchema({ title, description, image, date, dateModified, url, author, inLanguage }: {
  title: string;
  description: string;
  image: string;
  date: string;
  dateModified?: string;
  url?: string;
  author?: string;
  inLanguage?: string;
}) {
  const absoluteImageUrl = image
    ? image.startsWith('http')
      ? image
      : `${SITE_URL}${image.startsWith('/') ? '' : '/'}${image}`
    : 'https://images.unsplash.com/photo-1475855581690-80accde3ae2b?auto=format&fit=crop&q=80&w=1200';

  const headline = title.length > 110 ? title.substring(0, 107) + '...' : title;

  // Plain-text description only: callers must pass excerpt, never HTML.
  const plainDescription = description ? description.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';

  // A named human author becomes a Person. Generic brand/team labels
  // stay an Organization (a "Person: Editorial Team" would be misleading).
  const isGeneric = !author || author === 'Chalet Express' || /editorial team|équipe éditoriale/i.test(author);
  const [personName, ...roleParts] = !isGeneric ? author.split(/\s+[-–—]\s+/) : [];
  const jobTitle = roleParts.join(' - ').trim();
  const trimmedName = personName ? personName.trim() : '';
  const authorNode = !isGeneric
    ? {
        '@type': 'Person',
        name: trimmedName,
        ...(jobTitle ? { jobTitle } : {}),
        ...(trimmedName === 'Mitch D.' ? { image: `${SITE_URL}/images/mitch-d.jpg` } : {}),
      }
    : { '@type': 'Organization', name: 'Chalet Express', url: SITE_URL };

  const safeIso = (d?: string) => {
    if (!d) return undefined;
    const dt = new Date(d);
    return Number.isNaN(dt.getTime()) ? undefined : dt.toISOString();
  };
  const publishedIso = safeIso(date);
  const modifiedIso = safeIso(dateModified) || publishedIso;

  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: headline,
    description: plainDescription,
    image: [absoluteImageUrl],
    ...(publishedIso ? { datePublished: publishedIso } : {}),
    ...(modifiedIso ? { dateModified: modifiedIso } : {}),
    inLanguage: inLanguage || 'en-CA',
    author: authorNode,
    publisher: {
      '@type': 'Organization',
      name: 'Chalet Express',
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
      },
    },
  };
  if (url) schema.mainEntityOfPage = { '@type': 'WebPage', '@id': url };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function FAQPageSchema({ items }: {
  items: { question: string; answer: string }[];
}) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function PlaceSchema({ name, description, image, url, address }: {
  name: string;
  description: string;
  image: string;
  url: string;
  address?: string;
}) {
  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name,
    description,
    image,
    url,
    containedInPlace: {
      '@type': 'Country',
      name: 'Canada',
    },
  };
  if (address) {
    // address here is a locality name (e.g. "Muskoka"), not a country.
    schema.address = { '@type': 'PostalAddress', addressLocality: address, addressCountry: 'CA' };
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}

export function ItemListSchema({ items, url }: {
  items: {
    name: string;
    image?: string;
    url?: string;
    price?: number;
    rating?: number;
    reviews?: number;
  }[];
  url: string;
}) {
  const listItems = items.slice(0, 50).map((item, i) => {
    const product: Record<string, any> = {
      '@type': 'Product',
      name: item.name,
      category: 'Vacation Rental',
    };
    if (item.image) product.image = item.image;
    if (item.url) product.url = item.url;

    if (item.price != null && item.price > 0) {
      const offer: Record<string, any> = {
        '@type': 'Offer',
        price: item.price,
        priceCurrency: 'CAD',
        availability: 'https://schema.org/InStock',
      };
      if (item.url) offer.url = item.url;
      product.offers = offer;
    }

    if (item.rating != null && item.rating > 0) {
      product.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: item.rating,
        reviewCount: item.reviews || 1,
      };
    }

    return {
      '@type': 'ListItem',
      position: i + 1,
      item: product,
    };
  });

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    url,
    numberOfItems: items.length,
    itemListElement: listItems,
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />;
}
