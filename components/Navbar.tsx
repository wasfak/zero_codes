"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Upload, Search, Database, GitCompare } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/upload", label: "Upload", icon: Upload },
  { href: "/records", label: "Records", icon: Search },
  { href: "/compare", label: "Compare", icon: GitCompare },
];

export function Navbar() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-800 bg-neutral-950/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-6 px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Database className="h-4 w-4 text-primary" />
          <span>PriceTracker</span>
        </Link>
        <nav className="flex items-center gap-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname?.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-neutral-900 text-foreground"
                    : "text-muted-foreground hover:bg-neutral-900/60 hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
