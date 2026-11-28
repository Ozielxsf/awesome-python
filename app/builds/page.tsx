import Link from "next/link";
import { MAX_BUILDS_PER_PLAYER } from "@/lib/config";
import { carLine } from "@/lib/builds";
import { getMe, listBuilds } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Builds · Spotted" };

export default async function Builds() {
  const tokenHash = await currentTokenHash();
  const [builds, me] = await Promise.all([listBuilds(tokenHash), tokenHash ? getMe(tokenHash) : null]);

  let cta;
  if (!me) cta = <Link href="/" className="btn ghost">Pick a handle to post your build</Link>;
  else if (me.build_count < MAX_BUILDS_PER_PLAYER) cta = <Link href="/builds/new" className="btn">Showcase your build</Link>;

  return (
    <section>
      <p className="legend">Builds · Owners&apos; lot</p>
      <h1 className="page-title">Built, not bought.</h1>
      <p className="lede">Owners show what they drive and every bolt they changed. Give respect where it&apos;s due.</p>
      {cta && <div className="cta-row">{cta}</div>}

      {builds.length === 0 ? (
        <p className="empty-note">No builds yet. Be the first on the wall.</p>
      ) : (
        <div className="build-feed">
          {builds.map((b) => (
            <Link key={b.id} href={`/builds/${b.id}`} className="build-card">
              <div className="build-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.cover_thumb} alt={b.title} loading="lazy" />
                {b.is_mine && <span className="mine-tag">Yours</span>}
              </div>
              <div className="build-meta">
                <div className="build-car dot">{carLine(b)}</div>
                <h2 className="build-title">{b.title}</h2>
                <div className="build-stats">
                  <span>{b.owner}</span>
                  <span>{b.mod_count} {b.mod_count === 1 ? "mod" : "mods"}</span>
                  {b.power && <span>{b.power}</span>}
                  <span className="hi">
                    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M13 6.5c3.5 0 6 2.4 6 5.5s-2.5 5.5-6 5.5V6.5ZM10 8H4m6 2.7H4m6 2.6H4M10 16H4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    {b.respect_count}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
