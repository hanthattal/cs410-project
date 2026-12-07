import ScoutSearch from "./scout-search";

export default function Home() {
  return (
    <main>
      <h1>NFL opponent scouting</h1>
      <p>Find passages about an opponent in football recaps, articles, and interviews.</p>
      <p className="muted">Demo collection. Fictional passages are available for Seattle, Chicago, and Buffalo.</p>
      <ScoutSearch />
    </main>
  );
}