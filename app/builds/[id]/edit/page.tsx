import { notFound } from "next/navigation";
import BuildForm from "@/components/BuildForm";
import { getBuild } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit build · Spotted" };

export default async function EditBuild({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tokenHash = await currentTokenHash();
  if (!tokenHash || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const build = await getBuild(tokenHash, id);
  if (!build || !build.is_mine) notFound();
  return (
    <section>
      <p className="legend">Edit build</p>
      <h1 className="page-title">{build.title}</h1>
      <BuildForm initial={build} />
    </section>
  );
}
