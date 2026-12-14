import { writeFile } from "node:fs/promises";

const { QUIZ_QUESTIONS } = await import("../src/content/quiz/questions.ts");
const bank = { version: "2026.12.1", questions: QUIZ_QUESTIONS };
const target = new URL("../cloudflare/api-worker/src/bank.json", import.meta.url);
await writeFile(target, `${JSON.stringify(bank, null, 2)}\n`, "utf8");
console.log(`Wrote ${QUIZ_QUESTIONS.length} questions to ${target.pathname}`);
