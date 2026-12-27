import { ArrowRight, BookHeart, Check, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/motion";
import { PwaInstallButton } from "@/components/pwa-install";
import { StoryPoster } from "@/components/story-poster";
import { catalogMinutes } from "@/content/stories/catalog";

export function LandingHero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <Reveal>
          <span className="eyebrow">
            <Sparkles size={14} /> A Bible companion for ages 3 to 18
          </span>
          <h1>
            Big questions.
            <br />
            Gentle truth.
            <br />
            <em>Always with you.</em>
          </h1>
          <p className="hero-lead">
            The complete Bible, beautiful stories, honest conversations, and a next step for real
            life, shaped for exactly where your child is growing.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/welcome">
              Find your path <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link className="button button-soft" href="/bible">
              Open the Bible
            </Link>
            <PwaInstallButton label="Download app" />
          </div>
          <div className="hero-trust">
            <span><Check size={14} /> 66 books</span>
            <span><Check size={14} /> No ads</span>
            <span><Check size={14} /> No public profiles</span>
            <span><Check size={14} /> Works offline</span>
          </div>
        </Reveal>
      </div>

      <Reveal className="hero-stage" delay={0.12}>
        <div className="hero-art">
          <StoryPoster slug="the-good-shepherd" title="The good shepherd" className="story-artwork" priority />
          <span className="hero-orb hero-orb-one" aria-hidden="true">✦</span>
          <span className="hero-orb hero-orb-two" aria-hidden="true">✦</span>
        </div>
        <div className="hero-moment-card">
          <div className="hero-moment-top">
            <span className="moment-icon"><BookHeart size={18} /></span>
            <span>A moment for today</span>
            <span className="live-dot">Now</span>
          </div>
          <strong>You are known by name.</strong>
          <p>“Yahweh is my shepherd; I shall lack nothing.”</p>
          <div className="hero-moment-footer">
            <span>Psalm 23:1, {catalogMinutes("9-12")} min story</span>
            <span className="round-arrow"><ArrowRight size={15} /></span>
          </div>
        </div>
        <div className="hero-sticker">
          <Star size={16} fill="currentColor" />
          <span>Made to feel<br /><strong>like home</strong></span>
        </div>
      </Reveal>
    </section>
  );
}
