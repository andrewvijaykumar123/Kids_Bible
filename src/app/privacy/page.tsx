import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Privacy and safety",
  description: "What Kids Bible stores, what it never collects, and where to find help.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="welcome-shell" id="main-content">
      <div className="page-theme-toggle"><ThemeToggle /></div>
      <section className="welcome-panel" aria-labelledby="privacy-title">
        <div className="welcome-step">
          <h1 id="privacy-title">Privacy and safety</h1>
          <p className="welcome-sub">
            Kids Bible is a product of Cornerstone Tech Advisory LLP. This is a plain language summary, not legal advice.
          </p>

          <h2>On this device</h2>
          <p>
            An age path, optional nickname, reading progress, bookmarks and settings stay in this browser. There are no
            ads, trackers or public profiles.
          </p>

          <h2>Optional anonymous usage counts</h2>
          <p>
            Off unless a grownup turns it on in the grownup space, and only on versions where a counting service is
            set up. It sends only the name of an activity (for example &ldquo;story finished&rdquo;), the age band and
            the date. It never sends a name, device, IP address, cookies, text a child typed, or which story was read.
            Browsers with Do Not Track on are never counted. Turning it off stops it immediately.
          </p>

          <h2>Optional grownup account</h2>
          <p>
            Only a parent or guardian can create one, using an email address and a link we send. If they choose to save
            progress, we store the age path, nickname and progress, encrypted, plus a record of when consent was given.
            A grownup can export or delete everything from the grownup space at any time.
          </p>

          <h2>AI study helps</h2>
          <p>
            Optional helps receive only an age band and the public Bible passage or story being read, and one short
            follow up question. No name, email or history is sent. Anything about harm or danger skips AI entirely and
            points to a trusted adult.
          </p>

          <h2>If a child needs help now</h2>
          <p>Tell a trusted grownup. In India you can also reach:</p>
          <ul>
            <li>Emergency services: 112</li>
            <li>Childline (children): 1098</li>
            <li>Tele-MANAS (mental health support): 14416</li>
          </ul>

          <h2>Your rights in India</h2>
          <p>
            Under India&rsquo;s Digital Personal Data Protection Act, 2023, a parent or guardian gives consent for a child,
            and can ask to see, correct or delete the data held about their family, or withdraw consent. Account data
            can be exported or deleted in the grownup space; you can also write to the grievance contact below. We
            keep account data only while the account exists and delete it when it is removed.
          </p>

          <h2>Contact</h2>
          <p>
            Questions, grievances or requests to see or delete data (Grievance contact, Cornerstone Tech Advisory LLP):{" "}
            <a href="mailto:wecare@cornerstonetech.co.in">wecare@cornerstonetech.co.in</a>.
          </p>
          <Link className="button button-soft" href="/">Back home</Link>
        </div>
      </section>
    </main>
  );
}
