import Link from "next/link";
import { notFound } from "next/navigation";
import DeleteBuildButton from "@/components/DeleteBuildButton";
import RespectButton from "@/components/RespectButton";
import Seg from "@/components/Seg";
import { carLine, MOD_CATEGORIES, MOD_CODE } from "@/lib/builds";
import { getBuild } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function BuildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const tokenHash = await currentTokenHash();
  const build = await getBuild(tokenHash, id);
  if (!build) notFound();

  const groups = MOD_CATEGORIES.map((c) => ({ c, mods: build.mods.filter((m) => m.category === c) })).filter((g) => g.mods.length);

  return (
    <article className="build-page">
      <Link href="/builds" className="back-link">← All builds</Link>

      <div className="gallery" tabIndex={0} aria-label="Photos, scroll sideways">
        {build.photos.map((p, i) => (
          <figure key={p.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.data} alt={`${build.title}, photo ${i + 1}`} loading={i === 0 ? "eager" : "lazy"} />
            <figcaption>{String(i + 1).padStart(2, "0")} / {String(build.photos.length).padStart(2, "0")}</figcaption>
          </figure>
        ))}
      </div>

      <header className="build-head">
        <p className="legend">Build · Owner {build.owner}</p>
        <h1 className="page-title">{build.title}</h1>
        <p className="car-line dot">{carLine(build)}</p>
      </header>

      <dl className="gauges">
        <div><dt className="legend">Output</dt><dd className="dot">{build.power || "—"}</dd></div>
        <div><dt className="legend">Mods</dt><dd><Seg value={String(build.mods.length).padStart(2, "0")} height={20} className="vfd" /></dd></div>
        <div><dt className="legend">Respect</dt><dd><Seg value={String(build.respect_count).padStart(3, "0")} height={20} className="vfd" /></dd></div>
      </dl>

      {!build.is_mine && <RespectButton buildId={build.id} count={build.respect_count} respected={build.respected} />}
      {build.is_mine && (
        <div className="owner-actions">
          <Link href={`/builds/${build.id}/edit`} className="btn small">Edit build</Link>
          <DeleteBuildButton buildId={build.id} />
        </div>
      )}

      {build.story && (
        <section className="story">
          <h2 className="section-label">The story</h2>
          {build.story.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
        </section>
      )}

      {groups.length > 0 && (
        <section className="mod-sheet">
          <h2 className="section-label">Diagnostic scan · {build.mods.length} {build.mods.length === 1 ? "code" : "codes"}</h2>
          {groups.map(({ c, mods }) => (
            <div key={c} className="mod-group">
              <h3>{c}</h3>
              <ol>
                {mods.map((m, i) => (
                  <li key={i}>
                    <span className="mod-n">{MOD_CODE[c]}-{String(i + 1).padStart(2, "0")}</span>
                    <span className="mod-part">{m.part}</span>
                    {m.note && <span className="mod-note">{m.note}</span>}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
