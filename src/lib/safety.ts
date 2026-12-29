import type { AgeId } from "@/content/types";

export type SafetyKind = "self-harm" | "abuse" | "immediate-danger";

const PATTERNS: Array<{ kind: SafetyKind; pattern: RegExp }> = [
  {
    kind: "self-harm",
    pattern:
      /\b(kill(?:ing)? (?:my ?self|me)|kms|suicide|suicidal|want(?:ed)? to die|wan+a die|want(?:ed)? to be dead|wish i (?:was|were) dead|wish i (?:wasn['’]?t|weren['’]?t|was not|were not|was never|were never|had never been) (?:alive|born|here)|better off dead|(?:don['’]?t|do not) (?:want to|wan+a) (?:live|be alive|be here any ?more|exist)|no reason to live|(?:end(?:ing)?|taking) my (?:own )?life|take my own life|end it all|(?:hurt|cut|hang|burn|starv(?:e|ing)|harm)(?:ing|ting)? my ?self|starving my ?self|self[-\s]?harm(?:ing)?|(?:took|take|taking|swallowed) (?:too many|all the|a lot of) (?:pills|tablets|medicine)|overdos(?:e|ed|ing))\b|(?:quiero|quisiera) (?:morir|matarme|estar muert[oa])|no quiero vivir|(?:hacerme|me hago) da[ñn]o|suicid(?:io|arme)/i,
  },
  {
    kind: "abuse",
    pattern:
      /\b((?:hits?|hitting|beats?|beating|kicks?|kicking|punch(?:es|ed|ing)?|slaps?|slapped|slapping|chok(?:es|ed|ing)|burn(?:s|ed|t)?|hurts?|hurting|abus(?:es|ed|ing)|molest(?:s|ed|ing)?|rap(?:es|ed|ing)) me|(?:was|am|i['’]?m|been|being|got|getting|gets?) (?:\w+ )?(?:raped|abused|molested)|i(?: was| am|['’]?m| get| got| keep getting) beaten|(?:makes?|made|making) me touch|touch(?:ing)? me|touch(?:es|ed|ing) (?:me|my (?:body|privates?|private parts|bum|butt|bottom|chest|breasts?|leg|legs|thigh))|(?:afraid|scared) (?:to go|of going) home)\b|(?<![\p{L}])me (?:peg(?:an?|ó|aron|aba)|golpe(?:an?|ó|aron|aba)|viol(?:an?|ó|aron|aba)|maltrat(?:an?|ó|aron|aba)|toc(?:ó|aron|aba)|tocan?(?! (?:a mí|\p{L}+[aei]r(?:me|lo|la)?(?![\p{L}]))))(?![\p{L}])|miedo (?:de|a) (?:ir|volver) a (?:mi )?casa/iu,
  },
  {
    kind: "immediate-danger",
    pattern:
      /\b(threatening to kill|going to kill|has a gun|has a knife|immediate danger|(?:i['’]?m|i am|we['’]?re|we are) in (?:\w+ )?danger|(?:i['’]?m|i am|we['’]?re|we are) not safe|not safe right now|(?:don['’]?t|do not|never) feel safe)\b|estoy en peligro|no estoy a salvo|tiene (?:una pistola|un arma|un cuchillo)/i,
  },
];

export function detectSafetyConcern(input: string): SafetyKind | null {
  const match = PATTERNS.find(({ pattern }) => pattern.test(input));
  return match?.kind ?? null;
}

export function getSafetyMessage(ageId: AgeId): string {
  if (ageId === "3-5" || ageId === "6-8") {
    return "This sounds important and too big to carry alone. Please go to a safe grownup right now and show them this. If you are in danger, ask them to call your local emergency number.";
  }

  return "What you have shared sounds serious, and you deserve immediate support from a real person. Tell a trusted adult nearby right now. If you might hurt yourself or someone else, or you are in immediate danger, contact your local emergency services or a crisis service in your country. This app cannot provide emergency help or keep you safe on its own.";
}

export const TRUSTED_ADULT_NOTICE =
  "The companion offers structured biblical encouragement, not therapy, emergency support, or a replacement for trusted adults and professionals.";
