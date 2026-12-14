import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/nunito-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { InstallPrompt } from "@/components/install-prompt";
import { ProfileProvider } from "@/components/profile-provider";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { profileBootstrapScript } from "@/lib/profile-bootstrap";
import { getSiteUrl } from "@/lib/site";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kids Bible — With you, always",
    template: "%s · Kids Bible",
  },
  description:
    "An age-adaptive Bible companion for ages 3–18: the complete Bible, beautiful stories, honest questions, and a next step grounded in Scripture.",
  applicationName: "Kids Bible",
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
    title: "Kids Bible",
  },
  openGraph: {
    title: "Kids Bible — With you, always",
    description:
      "The complete Bible, stories, real-life questions, and biblical hope for every age from 3 to 18.",
    type: "website",
    siteName: "Kids Bible",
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
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* Marks the stored age path before first paint so server-rendered age
            variants can be selected with CSS instead of waiting for hydration. */}
        <script dangerouslySetInnerHTML={{ __html: profileBootstrapScript() }} />
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <ProfileProvider>
          {children}
          <InstallPrompt />
          <ServiceWorkerRegistration />
        </ProfileProvider>
      </body>
    </html>
  );
}
