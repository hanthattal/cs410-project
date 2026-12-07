import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createSearchIndex, type Article } from "./bm25";

const corpusPath = resolve(process.cwd(), "../backend/data/nfl_scouting_2025.jsonl");

let index: Promise<ReturnType<typeof createSearchIndex>> | undefined;

export function getSearchIndex() {
  index ??= readFile(corpusPath, "utf8")
    .then((file) => {
      const articles = file.split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line) as Article);
      return createSearchIndex(articles);
    })
    .catch((error: unknown) => {
      index = undefined;
      throw error;
    });
  return index;
}
