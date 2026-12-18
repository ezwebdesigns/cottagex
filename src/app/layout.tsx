import type { Metadata } from "next";
import { headers } from "next/headers";
import { Radio_Canada, Urbanist } from "next/font/google";
import Script from "next/script";
import { Analytics } from '@vercel/analytics/next';
import { OrganizationSchema, WebSiteSchema } from "@/components/seo/SchemaOrg";
import "./globals.css";

const radioCanada = Radio_Canada({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-radio-canada",
});

const urbanist = Urbanist({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-urbanist",
});

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const pathname = h.get("x-pathname") || "/";
  const locale = h.get("x-locale") || "en";
  const isAdmin = pathname.includes('/admin');

  const maintenance = process.env.MAINTENANCE_MODE === 'true' && !isAdmin;

  if (maintenance) {
    return {
      title: "Maintenance en cours | Chalet Express",
      description: "Chalet Express est temporairement en maintenance. Nous serons de retour sous peu.",
      robots: { index: false, follow: false },
    };
  }

  const enPath = pathname.replace(/^\/(fr|en)/, "/en");
  const frPath = pathname.replace(/^\/(fr|en)/, "/fr");

  return {
    title: {
      default: "Canadian Cottage Rentals",
      template: "%s | Chalet Express",
    },
    description: "Find your perfect Canadian escape. Premium lake houses and mountain lodges across Canada.",
    metadataBase: new URL("https://chaletexpress.com"),
    verification: {
      google: "yz9bZoUjZoCaW-GNRrHOKML8dJjNSu00Egdknc3wrQw",
    },
    alternates: {
      canonical: `https://chaletexpress.com${pathname}`,
      languages: {
        en: `https://chaletexpress.com${enPath}`,
        fr: `https://chaletexpress.com${frPath}`,
        "x-default": `https://chaletexpress.com${enPath}`,
      },
    },
    openGraph: {
      siteName: "Chalet Express",
      type: "website",
      locale: locale === "fr" ? "fr_CA" : "en_CA",
    },
    twitter: {
      card: "summary_large_image",
    },
    robots: {
      index: !isAdmin,
      follow: !isAdmin,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const h = await headers();
  const pathname = h.get("x-pathname") || "/";
  const locale = h.get("x-locale") || "en";
  const isAdmin = pathname.includes('/admin');

  const maintenance = process.env.MAINTENANCE_MODE === 'true' && !isAdmin;

  if (maintenance) {
    return (
      <html lang="en" className={`${radioCanada.variable} ${urbanist.variable} h-full antialiased`}>
        <body className="min-h-full flex flex-col items-center justify-center bg-gray-50">
          <main className="text-center px-4">
            <h1 className="text-5xl font-bold text-gray-900 mb-4">Chalet Express</h1>
            <div className="w-16 h-1 bg-yellow-400 mx-auto mb-6" />
            <p className="text-xl text-gray-600 mb-2">Maintenance en cours</p>
            <p className="text-gray-500">Nous serons de retour sous peu. Merci de votre patience.</p>
            <p className="text-gray-500 mt-6">We will be back shortly. Thank you for your patience.</p>
          </main>
          <Analytics />
        </body>
      </html>
    );
  }

  // headers() already called above

  return (
    <html lang={locale} className={`${radioCanada.variable} ${urbanist.variable} h-full antialiased`}>
      <head>
        <OrganizationSchema />
        <WebSiteSchema />

        {/* Google AdSense */}
        <meta name="google-adsense-account" content="ca-pub-6055062214366488" />

        {/* Impact affiliate */}
        <meta name='impact-site-verification' content='b04bfb7c-923c-4ea7-b8a0-81fc38e34365' />

        {/* Impact tracking — transforme les liens affiliés et tracke les impressions */}
        <Script
          id="impact-tracking"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(i,m,p,a,c,t){c.ire_o=p;c[p]=c[p]||function(){(c[p].a=c[p].a||[]).push(arguments)};t=a.createElement(m);var z=a.getElementsByTagName(m)[0];t.async=1;t.src=i;z.parentNode.insertBefore(t,z)})('https://utt.impactcdn.com/P-A3676759-1993-4858-8ec0-e58d59aef6931.js','script','impactStat',document,window);impactStat('transformLinks');impactStat('trackImpression');`
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
