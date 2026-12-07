# Scoutbook frontend

Scoutbook is the CS 410 opponent scouting search app. It ranks official NFL team articles from the 2025 season using BM25.

## Run locally

Use Node.js 24 and run these commands from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Choose an opponent, enter a question or try the blitz example, and select **Search**. Each result links to the original article.

Run `npm run lint` and `npm run build` from `frontend/` to validate changes.

## Scouting search API

The server builds an in-memory index from the [2025 article corpus](../backend/data/nfl_scouting_2025.jsonl) on first use. Restart the server after replacing the corpus.

- `GET /api/teams` returns each team's `id`, `name`, and `article_count`.
- `GET /api/search?team_id=CHI&q=pass+rush&limit=5` returns the team, query, and ranked results. Each result includes the article ID, title, source URL, publication timestamp, article type, score, and a short excerpt. The limit defaults to 10 and accepts 1 through 50.

The [TypeScript ranker](lib/search/bm25.ts) uses full article text and computes BM25 statistics within each team. It defaults to `k1 = 1.2` and `b = 0.75`. Article IDs match the [relevance answer key](../backend/data/scouting_qrels_2025.json) for evaluation.
