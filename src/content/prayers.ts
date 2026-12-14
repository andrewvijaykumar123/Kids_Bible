import type { TraditionId } from "@/content/bible/translations";

export interface TraditionPrayer {
  title: string;
  text: string;
  note: string;
  /** Every entry stays "draft" until a named reviewer for that tradition approves the wording. */
  review: "draft" | "approved";
}

const OUR_FATHER_WITH_DOXOLOGY =
  "Our Father, who art in heaven, hallowed be thy name. Thy kingdom come, thy will be done, on earth as it is in heaven. Give us this day our daily bread, and forgive us our trespasses, as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. For thine is the kingdom, and the power, and the glory, for ever. Amen.";

export const TRADITION_PRAYERS: Record<TraditionId, readonly TraditionPrayer[]> = {
  protestant: [
    { title: "A prayer before reading", text: "Open my eyes, that I may see wondrous things out of your law. Amen.", note: "Psalm 119:18, World English Bible", review: "draft" },
    { title: "The Lord's Prayer", text: OUR_FATHER_WITH_DOXOLOGY, note: "Traditional Protestant wording", review: "draft" },
    { title: "A prayer for bedtime", text: "In peace I will both lay myself down and sleep, for you, Yahweh, alone make me live in safety. Amen.", note: "Psalm 4:8, World English Bible", review: "draft" },
  ],
  catholic: [
    { title: "Hail Mary", text: "Hail Mary, full of grace, the Lord is with thee. Blessed art thou amongst women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.", note: "A traditional Catholic prayer", review: "draft" },
    { title: "Our Father", text: "Our Father, who art in heaven, hallowed be thy name. Thy kingdom come, thy will be done, on earth as it is in heaven. Give us this day our daily bread, and forgive us our trespasses, as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.", note: "Traditional Catholic wording", review: "draft" },
    { title: "Glory Be", text: "Glory be to the Father, and to the Son, and to the Holy Spirit: as it was in the beginning, is now, and ever shall be, world without end. Amen.", note: "A traditional Catholic prayer", review: "draft" },
  ],
  orthodox: [
    { title: "The Jesus Prayer", text: "Lord Jesus Christ, Son of God, have mercy on me, a sinner.", note: "A traditional Orthodox prayer", review: "draft" },
    { title: "The Trisagion", text: "Holy God, Holy Mighty, Holy Immortal, have mercy on us.", note: "A traditional Orthodox prayer", review: "draft" },
    { title: "Our Father", text: OUR_FATHER_WITH_DOXOLOGY, note: "Traditional Orthodox wording", review: "draft" },
  ],
  anglican: [
    { title: "Gloria Patri", text: "Glory be to the Father, and to the Son, and to the Holy Ghost; as it was in the beginning, is now, and ever shall be, world without end. Amen.", note: "A traditional Anglican prayer", review: "draft" },
    { title: "Our Father", text: OUR_FATHER_WITH_DOXOLOGY, note: "Traditional Anglican wording", review: "draft" },
    { title: "Before reading", text: "Let the words of my mouth, and the meditation of my heart, be acceptable in thy sight, O Lord, my strength, and my redeemer. Amen.", note: "Psalm 19:14, King James Version", review: "draft" },
  ],
};

/** Picks one prayer per tradition per day; `day` is a day-of-year number. */
export function prayerFor(tradition: TraditionId, day: number): TraditionPrayer {
  const list = TRADITION_PRAYERS[tradition];
  return list[Math.abs(day) % list.length];
}
