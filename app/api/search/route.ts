import { tokenize } from "@/lib/search/bm25";
import { getSearchIndex } from "@/lib/search/corpus";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const teamId = params.get("team_id")?.trim().toUpperCase();
  const query = params.get("q")?.trim();
  const rawLimit = params.get("limit");
  const limit = rawLimit === null ? 10 : Number(rawLimit);

  if (!teamId) {
    return Response.json({ error: "Provide a team_id." }, { status: 400 });
  }
  if (!query || query.length > 500 || tokenize(query).length === 0) {
    return Response.json({ error: "Provide a search query with terms and at most 500 characters." }, { status: 400 });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return Response.json({ error: "Limit must be an integer between 1 and 50." }, { status: 400 });
  }

  const index = await getSearchIndex();
  if (!index.hasTeam(teamId)) {
    return Response.json({ error: "Unknown team_id." }, { status: 404 });
  }

  return Response.json({ team_id: teamId, query, results: index.search(teamId, query, limit) });
}
