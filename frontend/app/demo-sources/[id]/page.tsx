import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate, mockPassages } from "../../scouting-data";

export function generateStaticParams() {
  return mockPassages.map(({ id }) => ({ id }));
}

export default async function DemoSource({ params }: PageProps<"/demo-sources/[id]">) {
  const { id } = await params;
  const passage = mockPassages.find((source) => source.id === id);
  if (!passage) notFound();

  return (
    <main>
      <Link href="/">← Opponent scouting search</Link>
      <article>
        <p className="muted">Fictional source</p>
        <h1>{passage.title}</h1>
        <p className="muted">{passage.source} · <time dateTime={passage.date}>{formatDate(passage.date)}</time></p>
        <p>{passage.context}</p>
        <blockquote>{passage.excerpt}</blockquote>
      </article>
    </main>
  );
}