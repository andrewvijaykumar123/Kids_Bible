import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/nunito-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { InstallPrompt } from "@/components/install-prompt";
import { MotionRoot } from "@/components/motion";
import { ProfileProvider } from "@/components/profile-provider";
import { PwaInstallProvider } from "@/components/pwa-install";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { COMPANY_NAME, PRODUCT_NAME, PRODUCT_TITLE } from "@/lib/brand";
import { getSiteUrl } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: PRODUCT_TITLE,
    template: `%s · ${PRODUCT_NAME}`,
  },
  description:
    "An age-adaptive Bible companion for ages 3–18: the complete Bible, beautiful stories, honest questions, and a next step grounded in Scripture.",
  applicationName: PRODUCT_NAME,
  authors: [{ name: COMPANY_NAME }],
  creator: COMPANY_NAME,
  publisher: COMPANY_NAME,
  other: {
    owner: COMPANY_NAME,
    "product-owner": COMPANY_NAME,
  },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false, address: false, email: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: PRODUCT_NAME,
  },
  openGraph: {
    title: PRODUCT_TITLE,
    description:
      "The complete Bible, stories, real-life questions, and biblical hope for every age from 3 to 18.",
    type: "website",
    siteName: PRODUCT_NAME,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f1e5" },
    { media: "(prefers-color-scheme: dark)", color: "#142b35" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <ProfileProvider>
          <MotionRoot>
            <PwaInstallProvider>
              {children}
              <InstallPrompt />
            </PwaInstallProvider>
            <ServiceWorkerRegistration />
          </MotionRoot>
        </ProfileProvider>
      </body>
    </html>
  );
}
