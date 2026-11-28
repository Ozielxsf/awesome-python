import { getMe, leaderboard } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Standings · Spotted" };

export default async function Leaderboard() {
  const tokenHash = await currentTokenHash();
  const [rows, me] = await Promise.all([leaderboard(), tokenHash ? getMe(tokenHash) : null]);

  return (
    <section>
      <p className="eyebrow">Standings</p>
      <h1 className="page-title">The <em>short list.</em></h1>
      {rows.length === 0 ? (
        <p className="lede">The board is empty. First spot takes the top line.</p>
      ) : (
        <ol className="ranks">
          {rows.map((row, i) => (
            <li key={`${row.nickname}-${i}`} className={me && row.nickname === me.nickname ? "you" : undefined}>
              <span className="rank">{String(i + 1).padStart(2, "0")}</span>
              <span className="who">
                {row.nickname}
                <span className="count">
                  {row.spot_count} {row.spot_count === 1 ? "car" : "cars"}
                  {me && row.nickname === me.nickname && <span className="you-tag"> · You</span>}
                </span>
              </span>
              <span className="pts">{row.points.toLocaleString()}<small>pts</small></span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
