import type { SearchResult } from "@/lib/search/bm25";

export const teams = {
  ari: "Arizona Cardinals",
  atl: "Atlanta Falcons",
  bal: "Baltimore Ravens",
  buf: "Buffalo Bills",
  car: "Carolina Panthers",
  chi: "Chicago Bears",
  cin: "Cincinnati Bengals",
  cle: "Cleveland Browns",
  dal: "Dallas Cowboys",
  den: "Denver Broncos",
  det: "Detroit Lions",
  gb: "Green Bay Packers",
  hou: "Houston Texans",
  ind: "Indianapolis Colts",
  jax: "Jacksonville Jaguars",
  kc: "Kansas City Chiefs",
  lv: "Las Vegas Raiders",
  lac: "Los Angeles Chargers",
  lar: "Los Angeles Rams",
  mia: "Miami Dolphins",
  min: "Minnesota Vikings",
  ne: "New England Patriots",
  no: "New Orleans Saints",
  nyg: "New York Giants",
  nyj: "New York Jets",
  phi: "Philadelphia Eagles",
  pit: "Pittsburgh Steelers",
  sf: "San Francisco 49ers",
  sea: "Seattle Seahawks",
  tb: "Tampa Bay Buccaneers",
  ten: "Tennessee Titans",
  wsh: "Washington Commanders",
};

export type Team = keyof typeof teams;
export const sourceTypes = ["Game recap", "Article", "Interview"] as const;
type SourceType = (typeof sourceTypes)[number];

type Passage = {
  id: string;
  team: Team;
  type: SourceType;
  title: string;
  source: string;
  date: string;
  excerpt: string;
  context: string;
  topic: string;
};

export const mockPassages: Passage[] = [
  {
    id: "hawks-pressure-recap", team: "sea", type: "Game recap",
    title: "Seahawks find an answer to second-half pressure",
    source: "Harbor Sideline", date: "2025-11-16", topic: "blitz pressure pass rush",
    excerpt: "When the defense sent a blitz, Seattle leaned on quick throws to the slot and kept a back in to help in protection.",
    context: "Seattle opened the second half with a seven-play drive. After surrendering a sack on the opening series, the Seahawks changed how they protected the quarterback.",
  },
  {
    id: "hawks-protection-interview", team: "sea", type: "Interview",
    title: "Seattle’s coordinator on adjusting protections",
    source: "The Huddle Room", date: "2025-10-22", topic: "blitz pressure pass rush",
    excerpt: "Against the slot blitz, we gave the quarterback a quick outlet and asked the running back to check the inside gap before releasing.",
    context: "In this sample interview, the offensive coordinator explains the changes the Seahawks made between their first and second drives.",
  },
  {
    id: "hawks-third-down", team: "sea", type: "Article",
    title: "Inside the Seahawks’ third-down package",
    source: "Fourth & Field", date: "2025-10-09", topic: "third down 3rd down conversion",
    excerpt: "On third-and-short, Seattle often showed a condensed set before running behind the right guard. In longer situations, the Seahawks spread the field and looked for a shallow crossing route.",
    context: "The sample film notebook compares two drives and groups the play calls by the distance needed to convert.",
  },
  {
    id: "hawks-red-zone", team: "sea", type: "Game recap",
    title: "Seattle holds inside the 20",
    source: "Harbor Sideline", date: "2025-09-28", topic: "red zone defense goal line",
    excerpt: "In the red zone, the Seahawks squeezed the middle with two inside defenders and made the offense finish drives with throws toward the boundary.",
    context: "The fictional opponent reached the 20-yard line three times in the second half. The Seahawks held on two of those trips.",
  },
  {
    id: "wolves-pressure", team: "chi", type: "Article",
    title: "Chicago gets the ball out against pressure",
    source: "Fourth & Field", date: "2025-11-04", topic: "blitz pressure pass rush",
    excerpt: "Chicago checked to a receiver screen twice when it saw a blitz look, using the outside receiver as the lead blocker.",
    context: "This sample film notebook follows Chicago through two possessions against a defense that showed extra rushers before the snap.",
  },
  {
    id: "wolves-red-zone", team: "chi", type: "Game recap",
    title: "Bears force two red-zone stops",
    source: "Ridge Sports Desk", date: "2025-10-18", topic: "red zone defense goal line",
    excerpt: "Chicago stayed in zone coverage inside the 20 and brought an extra defender into the box near the goal line.",
    context: "In this fictional game, the Bears protected a one-score lead through the final two possessions.",
  },
  {
    id: "bears-third-down", team: "buf", type: "Interview",
    title: "Buffalo’s play caller on third and short",
    source: "The Huddle Room", date: "2025-11-12", topic: "third down 3rd down conversion",
    excerpt: "We liked our quick out on third down when the corner was giving us room. With a yard to go, we still wanted to run behind our center.",
    context: "In this fictional interview, Buffalo’s play caller describes how distance and cornerback alignment informed the call.",
  },
  {
    id: "bears-blitz", team: "buf", type: "Game recap",
    title: "Bills counter late pressure with screens",
    source: "Valley Football Desk", date: "2025-09-14", topic: "blitz pressure pass rush",
    excerpt: "Buffalo answered the fourth-quarter blitz with two screens to the running back, including one that kept the final drive alive.",
    context: "The fictional Bills took over with four minutes left and leaned on short passes to keep their last possession moving.",
  },
];

export async function searchPassages(team: Team, question: string) {
  const params = new URLSearchParams({ team_id: team, q: question });
  const response = await fetch(`/api/search?${params}`);
  if (response.status === 400 || response.status === 404) return [];
  if (!response.ok) throw new Error(`Search returned HTTP ${response.status}.`);

  const { results } = (await response.json()) as { results: SearchResult[] };
  return results.map((article) => ({
    id: article.id,
    title: article.title,
    type: article.article_type === "game_recap"
      ? "Game recap"
      : ["press_conference", "postgame_quotes"].includes(article.article_type) ? "Interview" : "Article",
    source: new URL(article.url).hostname.replace(/^www\./, ""),
    date: article.published_at,
    excerpt: article.snippet,
    url: article.url,
  }));
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  }).format(new Date(date));
}
