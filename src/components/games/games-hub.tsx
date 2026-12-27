"use client";

import { ArrowRight, Gamepad2 } from "lucide-react";
import Link from "next/link";
import { ForReader, Stars } from "@/components/games/game-ui";
import { useProfile } from "@/components/profile-provider";
import { GAMES } from "@/content/games/list";

export function GamesHub() {
  const { profile } = useProfile();
  return (
    <ForReader>
      {() => (
        <div className="games-page">
          <header>
            <span className="eyebrow"><Gamepad2 size={14} aria-hidden="true" /> Play and learn</span>
            <h1>Bible games</h1>
            <p>Pick a game and play at your own pace. There are no timers, and nobody else sees your stars.</p>
          </header>
          <ul className="games-grid">
            {GAMES.map((game) => {
              const record = profile?.games[game.id];
              return (
                <li key={game.id}>
                  <Link className="game-card" href={game.href}>
                    <span className="game-emoji" aria-hidden="true">{game.emoji}</span>
                    <h2>{game.title}</h2>
                    <p>{game.blurb}</p>
                    {record ? <Stars count={record.stars} size={20} /> : <span className="game-new">New to you</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link className="text-link" href="/memory">Learn a verse by heart <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      )}
    </ForReader>
  );
}
