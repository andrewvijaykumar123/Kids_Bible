import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { DonationSection } from "@/components/landing/donation";
import { LandingHero } from "@/components/landing/hero";
import { AgeSection, StoriesSection } from "@/components/landing/ages-stories";
import {
  CompanionSection,
  TrustSection,
  VerseSection,
} from "@/components/landing/trust";

export default function LandingPage() {
  return (
    <div className="marketing">
      <header className="site-header">
        <Brand />
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#ages">Every age</a>
          <a href="#stories">Stories</a>
          <a href="#safe">Safety</a>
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
        <p>Scripture quotations use the World English Bible, a public-domain translation.</p>
        <div>
          <Link href="/parent">Grown-ups</Link>
          <Link href="/scripture">Scripture</Link>
          <Link href="#support">Support this work</Link>
          <Link href="/offline">Offline help</Link>
        </div>
        <small>© {new Date().getFullYear()} Kids Bible. A product of Cornerstone Tech Advisory LLP. Made with care for curious hearts.</small>
      </footer>
    </div>
  );
}
