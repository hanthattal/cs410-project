# Scoutbook

Scoutbook is a CS 410 search tool for scouting NFL opponents. Choose a team and ask a football question to find ranked game recaps, film reviews, interviews, and other articles from official team sites. The bundled 2025 dataset contains 464 articles across 11 teams, including the playoffs played in early 2026.

## Motivation

When coaches and players scout an opponent, a question like “How do they respond to a blitz?” can send them through several game recaps, film reviews, and interviews. Scoutbook gives them one place to search a team's coverage and jump to the original articles for evidence they can use in game preparation.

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

Use the 10 development questions to tune retrieval. Run the 20 held out test questions after freezing the settings. Both splits search the full corpus.

The command reruns each query and calculates Precision@5 from the saved relevance labels. Each question contributes its number of relevant results divided by five, and the reported score is the average.

The [development review](evaluation/scouting_dev_review.json) and [test review](evaluation/scouting_test_review.json) contain the ranked results, grading rules, and labels. To correct a judgment, edit its `relevant` field to `1` or `0`, then rerun the command. For a new ranking, give the evaluator a fresh filename, for example `npm run eval:scouting -- dev evaluation/dev-v2.json`. It seeds known labels from the [answer key](data/scouting_qrels_2025.json) and reports a score after all returned results have been judged.

## Results

We got a relevant article as the first result for **9 out of 10 dev questions (90%)** and **15 out of 20 test questions (75%)**. For most questions on both sets, the first article already gave us something useful.

| Set | Relevant result ranked first | At least one relevant result in the top 5 | Precision@5 |
| --- | ---: | ---: | ---: |
| Dev | **9/10 (90%)** | 10/10 (100%) | 34% |
| Test | **15/20 (75%)** | 19/20 (95%) | 38% |

On the test set, we found something relevant in the top five for all but one question. Across all five spots per question, 38 out of 100 results were relevant. There’s still room to improve which articles show up after the first result.

## How it works

### Article collection

The bundled [JSONL snapshot](data/nfl_scouting_2025.jsonl) came from official team news sitemaps, filtered by season dates and recurring headline formats. Each line stores one article with its full body, team, article type, title, publication time, and source URL. The article ID is a hash of the URL. The same ID connects a search result to its relevance labels. See the [dataset schema](data/README.md) and [team by team coverage](data/DATASET.md).

| Article type | Count | Examples |
| --- | ---: | --- |
| Game recaps | 200 | Bears **Game Recap**, Vikings **Game Observations**, Seahawks **Rapid Reactions** |
| Press conference transcripts | 123 | Patriots and Ravens written Q&A |
| Postgame quotes | 37 | **What the Seahawks Said** and Patriots postgame quotes |
| Postgame analysis | 36 | Eagles **Official Review** and Packers **Rapid Reaction** |
| Film reviews | 20 | Patriots **After Further Review** |
| Game notes | 18 | Packers **Game Notes** |
| Game previews | 17 | Lions **5 Things to Watch** |
| Coach takeaways | 13 | Bears **5 Things** |

### From question to reslts

1. The [React search form](app/scout-search.tsx) passes the team and question to the [client adapter](app/scouting-data.ts). The adapter encodes them as URL parameters and sends a `GET` request.
2. The [Next.js search route](app/api/search/route.ts) validates the query and normalizes the team abbreviation to uppercase. It asks the corpus loader for the index and searches only the selected team's articles.
3. The [corpus loader](lib/search/corpus.ts) reads the file and builds the index on the first request. It stores the promise in memory so simultaneous requests can share the same build. If loading fails, the next request can retry. Restart Next.js after replacing the corpus to load the new snapshot.
4. The route returns the ranked article metadata, BM25 scores, and short excerpts from the start of each article. The client renders these in rank order and links to the original sources.

### What the results look like

BM25 looks up the words in the question in an index built from the selected team's article bodies. For example, when you select Chicago and search “how did the bears come back against green bay in the playoffs?”, the official wild card recap ranks first and Ben Johnson's takeaways rank second. Both describe how Chicago erased the deficit.


### Search API

`GET /api/search?team_id=CHI&q=pass+rush&limit=5` returns `team_id`, `query`, and a ranked `results` array. Each result includes an article ID, title, source URL, publication timestamp, article type, score, and snippet.

| Parameter | Behavior |
| --- | --- |
| `team_id` | Required team abbreviation, such as `CHI` or `MIN`. |
| `q` | Required query containing searchable terms, up to 500 characters. |
| `limit` | Optional integer from 1 through 50. Defaults to 10. |
