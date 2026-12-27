"use client";

import { ChoiceGame } from "@/components/games/choice-game";
import { ForReader } from "@/components/games/game-ui";
import { BLANKS } from "@/content/games/blanks";
import { CHARACTERS } from "@/content/games/people";
import { SCRIPTURES } from "@/content/scriptures";
import { buildMissingRounds, buildWhoRounds } from "@/lib/games";

export function WhoGame() {
  return (
    <ForReader>
      {(ageId) => <ChoiceGame key={ageId} id="who" clueLabel="Another clue" build={() => buildWhoRounds(CHARACTERS, ageId)} />}
    </ForReader>
  );
}

export function MissingGame() {
  return (
    <ForReader>
      {(ageId) => <ChoiceGame key={ageId} id="missing" clueLabel="Give me a clue" build={() => buildMissingRounds(BLANKS, SCRIPTURES, ageId)} />}
    </ForReader>
  );
}
