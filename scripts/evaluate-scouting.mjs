import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createSearchIndex } from "../lib/search/bm25.ts";

const [split = "test", output] = process.argv.slice(2);
if (process.argv.length > 4 || !["dev", "test"].includes(split)) {
  throw new Error("Usage: npm run eval:scouting -- [dev|test] [review-file.json]");
}

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const reviewPath = resolve(output ?? resolve(projectRoot, "evaluation", `scouting_${split}_review.json`));
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const cutoff = 5;
const articles = readFileSync(resolve(projectRoot, "data/nfl_scouting_2025.jsonl"), "utf8")
  .split(/\r?\n/)
  .filter((line) => line.trim())
  .map((line) => JSON.parse(line));
const questions = readJson(resolve(projectRoot, "data/scouting_questions_2025.json"))
  .filter((question) => question.split === split);
const answerKey = readJson(resolve(projectRoot, "data/scouting_qrels_2025.json"));
const index = createSearchIndex(articles);

const ranked = questions.map(({ id, team_id, question }) => {
  const { expected_answer, relevance_rule, judgments } = answerKey[id];
  return {
    id,
    team_id,
    question,
    expected_answer,
    relevance_rule,
    results: index.search(team_id, question, cutoff).map(({ id: articleId, title, url, snippet }) => ({
      article_id: articleId,
      title,
      url,
      snippet,
      relevant: judgments[articleId] ?? null,
    })),
  };
});

let review = { split, cutoff, queries: ranked };
try {
  review = readJson(reviewPath);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  mkdirSync(dirname(reviewPath), { recursive: true });
  writeFileSync(reviewPath, JSON.stringify(review, null, 2) + "\n", { flag: "wx" });
}

if (review.split !== split || review.cutoff !== cutoff || review.queries.length !== ranked.length) {
  throw new Error("The review file does not match this evaluation. Use a new review filename.");
}

let judged = 0;
let relevant = 0;
let relevantAtOne = 0;
let queriesWithHit = 0;
const totalResults = ranked.reduce((total, query) => total + query.results.length, 0);
const byTeam = new Map();
for (const [position, query] of review.queries.entries()) {
  const current = ranked[position];
  if (
    query.id !== current.id ||
    query.team_id !== current.team_id ||
    query.question !== current.question ||
    query.results.length !== current.results.length ||
    query.results.some((result, rank) => result.article_id !== current.results[rank].article_id)
  ) {
    throw new Error(`The ranking or query changed for ${current.id}. Use a new review filename.`);
  }

  let hits = 0;
  for (const result of query.results) {
    const label = result.relevant;
    if (label === null) continue;
    if (label !== 0 && label !== 1) {
      throw new Error(`Invalid relevance label in ${query.id}. Use 0, 1, or null.`);
    }
    judged++;
    hits += label;
  }
  relevant += hits;
  relevantAtOne += Number(query.results[0]?.relevant === 1);
  queriesWithHit += Number(hits > 0);
  const team = byTeam.get(query.team_id) ?? { queries: 0, relevant: 0 };
  team.queries++;
  team.relevant += hits;
  byTeam.set(query.team_id, team);
}

const format = (score) => (100 * score).toFixed(1) + "%";
console.log(`${split}: ${ranked.length} queries, ${judged}/${totalResults} returned articles judged`);
console.log(reviewPath);
if (judged < totalResults) {
  console.log(`Set the remaining ${totalResults - judged} null labels to 1 (relevant) or 0 (irrelevant), then rerun.`);
} else {
  if (review.reviewed_by) console.log(`Labels: ${review.reviewed_by}`);
  console.log(`Precision@${cutoff}: ${format(relevant / (ranked.length * cutoff))} (${relevant}/${ranked.length * cutoff})`);
  console.log(`Relevant first result: ${format(relevantAtOne / ranked.length)} (${relevantAtOne}/${ranked.length} queries)`);
  console.log(`At least one relevant result in the top ${cutoff}: ${format(queriesWithHit / ranked.length)} (${queriesWithHit}/${ranked.length} queries)`);
  for (const [team, result] of byTeam) {
    console.log(`  ${team}: ${format(result.relevant / (result.queries * cutoff))} across ${result.queries} queries`);
  }
}
