import '../styles/globals.css';
// eslint-disable-next-line camelcase
import { IBM_Plex_Mono as IBMPlexMono, IBM_Plex_Sans_KR as IBMPlexSansKR } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import Script from 'next/script';
import Providers from '../components/providers';
import SiteHeader from '../components/site-header';
import SiteFooter from '../components/site-footer';
import {
  OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL, buildOpenGraph,
} from '../lib/site';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

const ibmPlexSansKr = IBMPlexSansKR({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
});

const ibmPlexMono = IBMPlexMono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  openGraph: buildOpenGraph(),
  twitter: {
    card: 'summary_large_image',
    images: [OG_IMAGE.url],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/apple-touch-icon.png',
  },
  alternates: {
    types: { 'application/rss+xml': [{ url: '/rss.xml', title: SITE_NAME }] },
  },
  verification: {
    other: {
      'google-site-verification': 'd6NqV68WVvXhJlU0h2Gh7LCUwicdl0An9s--sfGmJik',
      'naver-site-verification': '57aa488e50d4d06af8edd6dee44dd998e2c256d4',
    },
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="ko"
      className={`${ibmPlexSansKr.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body>
        <a href="#page-content" className="skipLink">
          본문으로 건너뛰기
        </a>
        <Providers>
          <SiteHeader />
          <div id="page-content" tabIndex={-1}>{children}</div>
          <SiteFooter />
        </Providers>
        <Analytics />
        {GA_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_ID}');
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
