import { Compass } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { ProductSignature } from "@/components/product-signature";
import "@/styles/responsive.css";

export default function NotFound() {
  return (
    <main className="not-found-shell" id="main-content">
      <div className="page-theme-toggle"><ThemeToggle /></div>
      <Brand />
      <div className="not-found-art"><Compass /></div>
      <span className="eyebrow">A different path</span>
      <h1>This page isn’t on the map.</h1>
      <p>The path may have changed, or the story may not be here yet. There is still somewhere good to begin.</p>
      <Link className="button button-primary" href="/home">Return to today</Link>
      <ProductSignature />
    </main>
  );
}
