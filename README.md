# Scoutbook

Scoutbook is a CS 410 search tool for scouting NFL opponents. Choose a team and ask a football question to find ranked game recaps, film reviews, interviews, and other articles from official team sites. The bundled 2025 dataset contains 464 articles across 11 teams, including the playoffs played in early 2026.

## Run the app

Install Node.js 24, then run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Select an opponent, enter a question such as “Are the Minnesota Vikings a blitzing team in 2025?”, and click **Search**. Each result shows a title, source, date, and short excerpt, with a link to the original article.

## Evaluate search

Run these commands from the repository root. They use the same TypeScript ranker as the web app and run directly in Node.js.

```sh
npm run eval:scouting -- dev
npm run eval:scouting -- test
```

Use the 10 development questions to tune retrieval. Run the 20 held-out test questions after freezing the settings. Both splits search the full corpus.

The command reruns each query and calculates Precision@5 from the saved relevance labels. Each question contributes its number of relevant results divided by five, and the reported score is the average. The saved baseline scored **34% on development** and **38% on test**. For 19 of the 20 test questions, at least one relevant article appeared in the top five.

The [development review](evaluation/scouting_dev_review.json) and [test review](evaluation/scouting_test_review.json) contain the ranked results, grading rules, and labels. To correct a judgment, edit its `relevant` field to `1` or `0`, then rerun the command.

## How it works

1. **Prepare the corpus.** The bundled snapshot came from official team news sitemaps and was filtered by season dates and recurring headline formats. The dataset stores [one article per JSONL line](data/nfl_scouting_2025.jsonl) with its text, source URL, and a stable ID based on that URL. The [dataset README](data/README.md) documents the schema.
2. **Load the index.** The Next.js [search route](app/api/search/route.ts) accepts `team_id`, `q`, and an optional `limit`. The [corpus loader](lib/search/corpus.ts) reads the JSONL file on the first request and shares the in memory index across requests.
3. **Rank articles.** The [TypeScript BM25 implementation](lib/search/bm25.ts) lowercases and tokenizes article bodies and queries, removes common stop words, and builds an inverted index for each team. It scores matching articles using term frequency, inverse document frequency, and document length normalization. Document frequency and average length come from the selected team's articles. The defaults are `k1 = 1.2` and `b = 0.75`.
4. **Display and evaluate results.** The [search UI](app/scout-search.tsx) sends the selected team and question to the route and renders the ranked response. The [evaluation script](scripts/evaluate-scouting.mjs) calls the same ranker and uses the saved article IDs to grade the returned results.

Run `npm run lint` and `npm run build` from the repository root to validate changes.

## Scouting search API

The server builds an in-memory index from the [2025 article corpus](data/nfl_scouting_2025.jsonl) on first use. Restart the server after replacing the corpus.

- `GET /api/search?team_id=CHI&q=pass+rush&limit=5` returns the team, query, and ranked results. Each result includes the article ID, title, source URL, publication timestamp, article type, score, and a short excerpt. The limit defaults to 10 and accepts 1 through 50.

The [TypeScript ranker](lib/search/bm25.ts) uses full article text and computes BM25 statistics within each team. It defaults to `k1 = 1.2` and `b = 0.75`. Article IDs match the [relevance answer key](data/scouting_qrels_2025.json) for evaluation.
