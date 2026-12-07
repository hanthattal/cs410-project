"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { formatDate, searchPassages, teams, type Team } from "./scouting-data";

const example = "How do they respond to a blitz?";
type Results = Awaited<ReturnType<typeof searchPassages>>;

export default function ScoutSearch() {
  const [team, setTeam] = useState<Team>("sea");
  const [question, setQuestion] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const picker = useRef<HTMLDetailsElement>(null);
  const input = useRef<HTMLInputElement>(null);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const query = question.trim();
    if (!query) {
      setError("Enter a question.");
      input.current?.focus();
      return;
    }

    setError("");
    setResults(null);
    setLoading(true);
    try {
      setResults(await searchPassages(team, query));
    } catch {
      setError("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form role="search" aria-label="Opponent scouting" onSubmit={handleSearch}>
        <span id="opponent-label" className="field-label">Opponent</span>
        <details className="team-picker" ref={picker}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}>
          <summary aria-labelledby="opponent-label current-team">
            <Image src={`/teams/${team}.png`} width={34} height={34} alt="" />
            <span id="current-team">{teams[team]}</span>
          </summary>
          <div className="team-options" role="group" aria-label="NFL teams">
            {(Object.keys(teams) as Team[]).map((id) => (
              <button key={id} type="button" disabled={loading} aria-pressed={id === team}
                onClick={() => {
                  setTeam(id);
                  setResults(null);
                  setError("");
                  if (picker.current) {
                    picker.current.open = false;
                    picker.current.querySelector("summary")?.focus();
                  }
                }}>
                <Image src={`/teams/${id}.png`} width={30} height={30} alt="" />
                {teams[id]}
              </button>
            ))}
          </div>
        </details>

        <label htmlFor="question">Question</label>
        <div className="search-row">
          <input id="question" ref={input} type="search" value={question} placeholder={example}
            maxLength={200} required onChange={(event) => setQuestion(event.target.value)} />
          <button type="submit" disabled={loading}>Search</button>
        </div>

        <button className="example" type="button" onClick={() => {
          setQuestion(example);
          input.current?.focus();
        }}>Try the blitz question</button>
      </form>

      <section aria-labelledby="results-heading">
        <h2 id="results-heading">Results</h2>
        <p className="muted" role="status">
          {loading ? "Searching…" : error || (results === null
            ? "Enter a question to see results."
            : results.length === 0
              ? "No matches. Try a keyword like “blitz” or “red zone.”"
              : `${results.length} ${results.length === 1 ? "result" : "results"}`)}
        </p>
        {results?.map((passage) => (
          <article key={passage.id}>
            <h3>{passage.title}</h3>
            <p className="muted">{passage.type} · {passage.source} · <time dateTime={passage.date}>{formatDate(passage.date)}</time></p>
            <p>{passage.excerpt}</p>
            <Link href={`/demo-sources/${passage.id}`} target="_blank" rel="noopener noreferrer">
              Open mock source (new tab)
            </Link>
          </article>
        ))}
      </section>
    </>
  );
}