# Scoutbook frontend

Scoutbook is the CS 410 opponent scouting search prototype. It uses NFL teams with fictional passages and source pages to demonstrate the search workflow.

## Run locally

Use Node.js 24 and run these commands from the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Choose an opponent, enter a question or try the blitz example, and select **Search**. Each card opens its fictional source in a new tab.

Run `npm run lint` and `npm run build` from `frontend/` to validate changes.

The mock collection and async search adapter live in `app/scouting-data.ts`. The adapter matches keywords from the submitted question against that opponent’s sample passages.
