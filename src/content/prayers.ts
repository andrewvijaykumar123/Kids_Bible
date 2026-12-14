import type { TraditionId } from "@/content/bible/translations";

export interface TraditionPrayer {
  title: string;
  text: string;
  note: string;
}

// DRAFT: short, widely used public-domain prayers. Each tradition's reviewer should confirm wording before wider promotion.
export const TRADITION_PRAYERS: Record<TraditionId, TraditionPrayer> = {
  protestant: {
    title: "A prayer before reading",
    text: "Open my eyes, that I may see wondrous things out of your law. Amen.",
    note: "Psalm 119:18, World English Bible",
  },
  catholic: {
    title: "Hail Mary",
    text: "Hail Mary, full of grace, the Lord is with thee. Blessed art thou amongst women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.",
    note: "A traditional Catholic prayer",
  },
  orthodox: {
    title: "The Jesus Prayer",
    text: "Lord Jesus Christ, Son of God, have mercy on me, a sinner.",
    note: "A traditional Orthodox prayer",
  },
  anglican: {
    title: "Gloria Patri",
    text: "Glory be to the Father, and to the Son, and to the Holy Ghost; as it was in the beginning, is now, and ever shall be, world without end. Amen.",
    note: "A traditional Anglican prayer",
  },
};
