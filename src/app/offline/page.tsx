import type { Metadata } from "next";
import { CloudOff } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { ProductSignature } from "@/components/product-signature";
import "@/styles/responsive.css";

export const metadata: Metadata = {
  title: "You’re offline",
  description: "A calm offline page for Kids Bible.",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="offline-shell" id="main-content">
      <div className="page-theme-toggle"><ThemeToggle /></div>
      <Brand />
      <div className="offline-art"><CloudOff /></div>
      <span className="eyebrow">A quiet pause</span>
      <h1>You’re offline for now.</h1>
      <p>
        The internet has stepped away, but you can return to pages you have already visited.
        Reconnect to load something new.
      </p>
      <Link className="button button-primary" href="/home">Try again</Link>
      <span className="offline-note">Your saved progress stays on this device.</span>
      <ProductSignature />
    </main>
  );
}
