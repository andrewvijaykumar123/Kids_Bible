import { ArrowRight, Check, Download, HeartHandshake, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/motion";
import { PwaInstallButton } from "@/components/pwa-install";
import { SCRIPTURES } from "@/content/scriptures";

export function CompanionSection() {
  return (
    <section className="companion-section">
      <Reveal className="companion-demo">
        <span className="companion-prompt"><HeartHandshake size={17} /> What’s on your heart today?</span>
        <div className="companion-chips">
          <span>I feel worried</span><span>Friendship</span><span>I made a mistake</span><span>I have questions</span>
        </div>
        <div className="companion-response">
          <span className="eyebrow">A gentle place to begin</span>
          <h3>You don’t have to carry it alone.</h3>
          <p>Bring your fear to God. Then name one trusted person who can help you take the next step.</p>
          <blockquote>“Don’t you be afraid, for I am with you.” <cite>Isaiah 41:10</cite></blockquote>
        </div>
      </Reveal>
      <Reveal className="companion-copy" delay={0.1}>
        <span className="eyebrow">A companion, not a replacement</span>
        <h2>Room for the questions they’re afraid to ask.</h2>
        <p>
          Structured, age-appropriate guidance helps children connect faith with everyday life. It
          never claims to be Jesus, never replaces a parent or pastor, and always makes room for
          real-world help.
        </p>
        <ul className="check-list">
          <li><Check /> Age-specific language and boundaries</li>
          <li><Check /> Safety escalation to trusted adults</li>
          <li><Check /> Works without an AI API key</li>
        </ul>
        <Link className="text-link" href="/companion">
          See how the companion works <ArrowRight size={16} />
        </Link>
      </Reveal>
    </section>
  );
}

export function VerseSection() {
  const verse = SCRIPTURES[2];
  return (
    <section className="verse-section">
      <Reveal className="verse-inner">
        <span className="verse-mark">“</span>
        <blockquote>{verse.text}</blockquote>
        <span className="verse-reference">
          {verse.reference} · {SCRIPTURES.length} curated promises and the complete 66-book Bible
        </span>
      </Reveal>
    </section>
  );
}

export function TrustSection() {
  return (
    <>
      <section className="safe-section" id="safe">
        <Reveal className="safe-card">
          <span className="safe-icon"><ShieldCheck /></span>
          <div>
            <span className="eyebrow">Built for trust</span>
            <h2>Their wonder is safe here.</h2>
            <p>
              No ads. No public profiles. No manipulative streaks. Their journey starts on this
              device, with simple grown-up controls and a clear path to the people who care.
            </p>
          </div>
          <Link className="button button-primary" href="/parent">
            Explore family safety <ArrowRight size={17} />
          </Link>
        </Reveal>
      </section>

      <section className="install-section">
        <Reveal className="install-copy">
          <span className="eyebrow">Take the calm with you</span>
          <h2>A quiet place in their pocket.</h2>
          <p>
            Install Kids Bible from the browser. No app store required. Read where Wi-Fi is thin,
            with stories and opened Bible chapters available offline after a first visit.
          </p>
          <PwaInstallButton className="button button-primary install-cta" label="Download Kids Bible" />
          <div className="install-steps">
            <span><b>1</b> Tap “Download Kids Bible”</span>
            <span><b>2</b> Confirm install or follow the guided steps</span>
            <span><b>3</b> Open it from your Home Screen</span>
          </div>
        </Reveal>
        <Reveal className="install-visual" delay={0.1}>
          <Download size={30} />
          <span>Kids Bible</span>
          <small>With you, always</small>
        </Reveal>
      </section>

      <section className="final-cta">
        <Reveal>
          <span className="eyebrow eyebrow-light">The next step can be small</span>
          <h2>You are never walking alone.</h2>
          <p>Start with three minutes and one story crafted for where they are.</p>
          <Link className="button button-cream" href="/welcome">
            Begin your path <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </Reveal>
      </section>
    </>
  );
}
