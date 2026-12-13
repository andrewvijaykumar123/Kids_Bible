import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const sourceDirectory = path.join(process.cwd(), "public", "bible-data");
const targetDirectory = path.join(process.cwd(), "public", "bible-chapters");

await rm(targetDirectory, { recursive: true, force: true });
await mkdir(targetDirectory, { recursive: true });

const files = (await readdir(sourceDirectory)).filter(
  (file) => file.endsWith(".json") && file !== "manifest.json",
);
let chapterCount = 0;

for (const file of files) {
  const book = JSON.parse(await readFile(path.join(sourceDirectory, file), "utf8"));
  if (!book || typeof book.slug !== "string" || !Array.isArray(book.chapters)) {
    throw new Error(`Unexpected Bible book shape in ${file}.`);
  }

  const bookDirectory = path.join(targetDirectory, book.slug);
  await mkdir(bookDirectory, { recursive: true });

  for (const chapter of book.chapters) {
    if (!Number.isInteger(chapter.number) || !Array.isArray(chapter.verses)) {
      throw new Error(`Unexpected chapter shape in ${file}.`);
    }
    await writeFile(
      path.join(bookDirectory, `${chapter.number}.json`),
      JSON.stringify({ number: chapter.number, verses: chapter.verses }),
      "utf8",
    );
    chapterCount += 1;
  }
}

console.log(`Generated ${chapterCount} chapter files in public/bible-chapters.`);
