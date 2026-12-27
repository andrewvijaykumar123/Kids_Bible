import { ArrowRight, BookHeart, Compass, HeartHandshake } from "lucide-react";
import Link from "next/link";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { StoryPoster } from "@/components/story-poster";
import { AGE_BANDS } from "@/content/ages";

export function AgeSection() {
  return (
    <section className="age-section" id="ages">
      <Reveal className="section-heading centered">
        <span className="eyebrow">One faith. Five growing worlds.</span>
        <h2>
          It speaks their language,
          <br />
          <em>at every age.</em>
        </h2>
        <p>
          From first wonder to honest questions about identity and purpose, the experience
          matures with them.
        </p>
      </Reveal>
      <Stagger className="age-grid">
        {AGE_BANDS.map((age, index) => (
          <StaggerItem className="age-card-shell" key={age.id}>
            <Link href={`/welcome?age=${age.id}`} className={`age-card age-${age.accent}`}>
              <span className="age-card-number">0{index + 1}</span>
              <span className="age-years">{age.years}</span>
              <h3>{age.name}</h3>
              <p>{age.description}</p>
              <span className="age-meta">{age.minutes}, {age.stage}</span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

export function StoriesSection() {
  return (
    <section className="stories-section" id="stories">
      <Reveal className="story-showcase">
        <div className="story-showcase-copy">
          <span className="eyebrow eyebrow-light">Scripture, made memorable</span>
          <h2>Not just heard.<br /><em>Lived.</em></h2>
          <p>
            Every story moves from wonder to reflection to one brave, practical step. Art, sound,
            and interaction serve the message, never the other way around.
          </p>
          <Link className="button button-cream" href="/stories">
            Enter the story library <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="showcase-art">
          <div className="showcase-art-back">
            <StoryPoster slug="the-world-god-made" title="The world God made" className="story-artwork" />
          </div>
          <div className="showcase-art-front">
            <StoryPoster slug="jesus-calms-the-storm" title="Peace in the storm" className="story-artwork" />
            <span className="showcase-caption">“Peace, be still.”</span>
          </div>
        </div>
      </Reveal>
      <Stagger className="feature-row">
        {[
          { icon: BookHeart, tone: "amber", title: "Rooted in the Bible", body: "Curated stories and exact Scripture references, clearly distinguished from reflection." },
          { icon: HeartHandshake, tone: "sage", title: "A safe place to wonder", body: "Guided conversations that encourage honest questions, safe boundaries, and trusted adults." },
          { icon: Compass, tone: "sky", title: "Faith for real life", body: "Fear, friendship, forgiveness, identity: one gentle next step at a time." },
        ].map(({ icon: Icon, tone, title, body }) => (
          <StaggerItem className="feature-card" key={title}>
            <span className={`feature-icon ${tone}`}><Icon /></span>
            <h3>{title}</h3>
            <p>{body}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
