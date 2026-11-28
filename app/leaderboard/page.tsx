import { getMe, leaderboard } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ranks · Spotted" };

export default async function Leaderboard() {
  const tokenHash = await currentTokenHash();
  const [rows, me] = await Promise.all([leaderboard(), tokenHash ? getMe(tokenHash) : null]);

  return (
    <section>
      <h1 className="page-title">Top spotters</h1>
      {rows.length === 0 ? (
        <p className="lede">No one's on the board yet. Spot a car and claim first place.</p>
      ) : (
        <ol className="ranks">
          {rows.map((row, i) => (
            <li key={`${row.nickname}-${i}`} className={me && row.nickname === me.nickname ? "you" : undefined}>
              <span className="rank">{i + 1}</span>
              <span className="who">{row.nickname}</span>
              <span className="count">{row.spot_count} cars</span>
              <span className="pts">{row.points.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
