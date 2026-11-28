import Seg from "@/components/Seg";
import { getMe, leaderboard } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ranks · Spotted" };

export default async function Leaderboard() {
  const tokenHash = await currentTokenHash();
  const [rows, me] = await Promise.all([leaderboard(), tokenHash ? getMe(tokenHash) : null]);

  return (
    <section>
      <p className="legend">Ranks · Timing board</p>
      <h1 className="page-title">Who&apos;s quickest.</h1>
      {rows.length === 0 ? (
        <p className="lede">The board is empty. First spot takes P1.</p>
      ) : (
        <ol className="timing">
          {rows.map((row, i) => {
            const you = me && row.nickname === me.nickname;
            return (
              <li key={`${row.nickname}-${i}`} className={you ? "you" : undefined}>
                <span className="pos">P{i + 1}</span>
                <span className="who dot">
                  {row.nickname}
                  <span className="count">{row.spot_count} {row.spot_count === 1 ? "car" : "cars"}{you ? " · you" : ""}</span>
                </span>
                <Seg value={String(row.points)} height={22} className="vfd" label={`${row.points} points`} />
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
