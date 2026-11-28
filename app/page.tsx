import SpotClient from "@/components/SpotClient";
import { DAILY_LIMIT } from "@/lib/config";
import { getMe } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Home() {
  const tokenHash = await currentTokenHash();
  const me = tokenHash ? await getMe(tokenHash) : null;
  return <SpotClient key={me?.id ?? "guest"} me={me} dailyLimit={DAILY_LIMIT} />;
}
