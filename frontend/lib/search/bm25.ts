export type Article = {
  id: string;
  team_id: string;
  team: string;
  season: number;
  article_type: string;
  title: string;
  url: string;
  published_at: string;
  text: string;
};

export type Team = {
  id: string;
  name: string;
  article_count: number;
};

export type SearchResult = Omit<Article, "text"> & {
  score: number;
  snippet: string;
};

type Posting = { article: Article; length: number; frequency: number };

type TeamIndex = {
  team: Team;
  totalLength: number;
  postings: Map<string, Posting[]>;
};

const STOP_WORDS = new Set(
  "a an and are as at be by did do does for from had has have how in is it of on or so that the their them they this to was were what when where which who why will with would".split(" "),
);

export function tokenize(text: string): string[] {
  const words = text.toLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.filter((word) => !STOP_WORDS.has(word));
}

function excerpt(text: string): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= 240) return normalized;
  const cutoff = normalized.lastIndexOf(" ", 239);
  return normalized.slice(0, cutoff > 0 ? cutoff : 239) + "…";
}

export function createSearchIndex(
  articles: Iterable<Article>,
  { k1 = 1.2, b = 0.75 }: { k1?: number; b?: number } = {},
) {
  if (!Number.isFinite(k1) || k1 < 0 || !Number.isFinite(b) || b < 0 || b > 1) {
    throw new RangeError("BM25 requires k1 >= 0 and b between 0 and 1.");
  }

  const indexes = new Map<string, TeamIndex>();

  for (const article of articles) {
    let index = indexes.get(article.team_id);
    if (!index) {
      index = {
        team: { id: article.team_id, name: article.team, article_count: 0 },
        totalLength: 0,
        postings: new Map(),
      };
      indexes.set(article.team_id, index);
    }

    const words = tokenize(article.text);
    index.team.article_count++;
    index.totalLength += words.length;

    const frequencies = new Map<string, number>();
    for (const word of words) {
      frequencies.set(word, (frequencies.get(word) ?? 0) + 1);
    }
    for (const [word, frequency] of frequencies) {
      const posting = { article, length: words.length, frequency };
      const postings = index.postings.get(word);
      if (postings) postings.push(posting);
      else index.postings.set(word, [posting]);
    }
  }

  const teams = [...indexes.values()]
    .map(({ team }) => team)
    .sort((left, right) => left.name.localeCompare(right.name));

  return {
    teams,
    hasTeam: (teamId: string) => indexes.has(teamId),
    search(teamId: string, query: string, limit = 10): SearchResult[] {
      const index = indexes.get(teamId);
      if (!index || index.totalLength === 0 || limit <= 0) return [];

      const count = index.team.article_count;
      const averageLength = index.totalLength / count;
      const scores = new Map<Article, number>();

      for (const word of new Set(tokenize(query))) {
        const postings = index.postings.get(word);
        if (!postings) continue;

        const idf = Math.log1p((count - postings.length + 0.5) / (postings.length + 0.5));
        for (const { article, length, frequency } of postings) {
          const lengthPenalty = k1 * (1 - b + (b * length) / averageLength);
          const score = idf * ((frequency * (k1 + 1)) / (frequency + lengthPenalty));
          scores.set(article, (scores.get(article) ?? 0) + score);
        }
      }

      return [...scores]
        .sort(([left, leftScore], [right, rightScore]) =>
          rightScore - leftScore ||
          right.published_at.localeCompare(left.published_at) ||
          left.id.localeCompare(right.id),
        )
        .slice(0, limit)
        .map(([{ text, ...article }, score]) => ({ ...article, score, snippet: excerpt(text) }));
    },
  };
}
