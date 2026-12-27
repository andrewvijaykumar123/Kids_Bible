import { useProfile } from "@/components/profile-provider";
import type { LocaleId } from "@/content/types";

/**
 * Interface strings only. Stories, Bible text and companion guidance are still English until
 * licensed or reviewed translations exist. Add a key to EN first; other locales fall back to it.
 */
const EN = {
  "nav.today": "Today",
  "nav.stories": "Stories",
  "nav.games": "Games",
  "nav.talk": "Talk",
  "nav.bible": "Bible",
  "nav.grownups": "Grownups",
  "nav.main": "Main navigation",
  "header.choosePath": "Choose a path",
  "header.switchReader": "Switch reader",
  "sound.mute": "Mute sounds",
  "sound.unmute": "Turn sounds on",
  "greeting.morning": "Good morning",
  "greeting.afternoon": "Good afternoon",
  "greeting.evening": "Good evening",
  "today.practice.verse": "Learn a verse",
  "nav.journey": "My journey",
  "nav.plans": "Reading plans",
  "nav.journal": "Prayer journal",
  "nav.cards": "Verse cards",
  "today.practice.quiz": "Play the quiz",
  "today.practice.bedtime": "Bedtime wind-down",
  "rail.note": "Small steps. Deep roots.",
} as const;

export type MessageKey = keyof typeof EN;

const ES: Partial<Record<MessageKey, string>> = {
  "nav.today": "Hoy",
  "nav.stories": "Historias",
  "nav.games": "Juegos",
  "nav.talk": "Hablar",
  "nav.bible": "Biblia",
  "nav.grownups": "Adultos",
  "nav.main": "Navegación principal",
  "header.choosePath": "Elige tu camino",
  "header.switchReader": "Cambiar de lector",
  "sound.mute": "Silenciar sonidos",
  "sound.unmute": "Activar sonidos",
  "greeting.morning": "Buenos días",
  "greeting.afternoon": "Buenas tardes",
  "greeting.evening": "Buenas noches",
  "today.practice.verse": "Aprende un versículo",
  "nav.journey": "Mi camino",
  "nav.plans": "Planes de lectura",
  "nav.journal": "Diario de oración",
  "nav.cards": "Tarjetas de versículos",
  "today.practice.quiz": "Jugar al cuestionario",
  "today.practice.bedtime": "Calma para dormir",
  "rail.note": "Pasos pequeños. Raíces profundas.",
};

const CATALOGS: Record<LocaleId, Partial<Record<MessageKey, string>>> = { en: EN, es: ES };

export const LOCALES: { id: LocaleId; label: string }[] = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
];

export function translate(locale: LocaleId, key: MessageKey): string {
  return CATALOGS[locale][key] ?? EN[key];
}

export function messageKeys(): MessageKey[] {
  return Object.keys(EN) as MessageKey[];
}

export function missingKeys(locale: LocaleId): MessageKey[] {
  return messageKeys().filter((key) => !CATALOGS[locale][key]);
}

export function useT(): (key: MessageKey) => string {
  const { profile } = useProfile();
  const locale = profile?.locale ?? "en";
  return (key) => translate(locale, key);
}
