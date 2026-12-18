import { ArrowRight } from "lucide-react";
import Link from "next/link";
import "@/styles/marketing.css";
import "@/styles/story-art.css";
import "@/styles/responsive.css";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { ReadingProgress } from "@/components/motion";
import { DonationSection } from "@/components/landing/donation";
import { LandingHero } from "@/components/landing/hero";
import { AgeSection, StoriesSection } from "@/components/landing/ages-stories";
import { ProductSignature } from "@/components/product-signature";
import {
  CompanionSection,
  TrustSection,
  VerseSection,
} from "@/components/landing/trust";

import { COMPANY_NAME, PRODUCT_NAME } from "@/lib/brand";

export default function LandingPage() {
  return (
    <div className="marketing">
      <ReadingProgress />
      <header className="site-header">
        <Brand />
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#ages">Every age</a>
          <a href="#stories">Stories</a>
          <a href="#safe">Safety</a>
          <ThemeToggle />
          <Link className="button button-ghost button-small" href="/welcome">
            Begin <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </nav>
      </header>

      <main id="main-content">
        <LandingHero />
        <AgeSection />
        <StoriesSection />
        <CompanionSection />
        <VerseSection />
        <TrustSection />
        <DonationSection />
      </main>

      <footer className="site-footer">
        <Brand />
        <p>Scripture quotations use the World English Bible, with a simpler Bible in Basic English reading for ages 3 to 12. Both are public domain translations.</p>
        <div>
          <Link href="/parent">Grownups</Link>
          <Link href="/scripture">Scripture</Link>
          <Link href="#support">Support this work</Link>
          <Link href="/offline">Offline help</Link>
          <Link href="/privacy">Privacy</Link>
        </div>
        <small>© {new Date().getFullYear()} {COMPANY_NAME}. {PRODUCT_NAME} is made with care for curious hearts. Build {process.env.NEXT_PUBLIC_BUILD}.</small>
        <ProductSignature />
      </footer>
    </div>
  );
}
