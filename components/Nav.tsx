"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Spot", icon: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm-7-3h2.6l1.6-2h5.6l1.6 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" },
  { href: "/garage", label: "Garage", icon: "M3 10 12 4l9 6v10h-4v-7H7v7H3V10Zm6 5h6m-6 3h6" },
  { href: "/leaderboard", label: "Ranks", icon: "M8 21V11m4 10V5m4 16v-7M4 21h16" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Main">
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={active ? "tab active" : "tab"} aria-current={active ? "page" : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={t.icon} />
            </svg>
            <span>{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
