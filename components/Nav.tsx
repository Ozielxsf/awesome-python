"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Laid out like a row of illuminated switchgear: the active one's LED is lit.
const TABS = [
  { href: "/", label: "Spot" },
  { href: "/garage", label: "Garage" },
  { href: "/builds", label: "Builds" },
  { href: "/leaderboard", label: "Ranks" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="switchgear" aria-label="Main">
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={active ? "switch on" : "switch"} aria-current={active ? "page" : undefined}>
            <span className="led" aria-hidden="true" />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
