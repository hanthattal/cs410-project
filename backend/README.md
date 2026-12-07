# 2025 NFL scouting dataset

The [2025 NFL scouting corpus](data/nfl_scouting_2025.jsonl) contains articles from 11 NFL teams. See [dataset coverage and sources](DATASET.md) for per-team counts, article series, and source links.

Each UTF-8 JSON line represents one article. Use `team_id` to filter by team and `text` as the full article text for BM25. Paragraphs and text tables are retained. Each source link points to the article on the team website.

| Field | Meaning |
| --- | --- |
| `id` | Stable SHA-256 hash of the canonical article URL |
| `team_id`, `team` | Team abbreviation and full name |
| `season` | NFL season start year, including playoff articles published the following calendar year |
| `article_type` | `game_recap`, `coach_takeaways`, `film_review`, `game_notes`, `game_preview`, `postgame_analysis`, `postgame_quotes`, or `press_conference` |
| `source`, `url` | Publisher hostname and canonical article URL |
| `title`, `published_at` | Article headline and source publication timestamp |
| `text` | Article body with paragraph breaks and table cells separated by pipes |

## Evaluate retrieval

Load [scouting questions](data/scouting_questions_2025.json) for the queries and [relevance judgments](data/scouting_qrels_2025.json) for grading. The answer key is keyed by query ID. It keeps the expected answer, a relevance rule, and a `judgments` object mapping article IDs to `1` for relevant or `0` for irrelevant. Each question starts with one verified positive example. An article ID absent from `judgments` is unjudged.

After freezing BM25 settings, run the test queries and grade any unjudged results in the top five using the relevance rule. Articles can earn credit for supporting any substantive part of the answer. Once the top five are judged, divide the number marked `1` by five for each query and average across the 20 test queries. If a query returns fewer than five articles, keep five as the denominator. Keep the answer key out of the ranking inputs.

## Rebuild

From the repository root, run this with Python 3.11 or newer, curl, and internet access.

```sh
python3 backend/build_dataset.py
```

The collector discovers articles from the team news sitemaps and checks each site's public crawl rules. It validates the article URL, format, publication date, and body before replacing the output. Pass `--output /path/to/dataset.jsonl` to save a copy elsewhere. The public archives can change over time.
