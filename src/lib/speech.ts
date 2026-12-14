/** Network voices add a variable start delay; a local English voice starts at once. */
export function pickVoice(): SpeechSynthesisVoice | null {
  const english = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  return (
    english.find((voice) => voice.localService && voice.lang === "en-US") ??
    english.find((voice) => voice.localService) ??
    null
  );
}
