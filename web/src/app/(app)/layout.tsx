"use client";

import { LayoutDashboard, LogOut, PlusCircle, ShieldCheck, Workflow } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { api, useApi } from "@/lib/api";
import { Button } from "@/components/ui";

const NAV = [
  { href: "/", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/systems/new", label: "Register system", Icon: PlusCircle },
  { href: "/flowchart", label: "How it works", Icon: Workflow },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: user } = useApi<{ email: string }>("/auth/me");

  async function signOut() {
    await api("/auth/logout", "POST");
    window.location.assign("/login");
  }

  return (
    <div className="md:flex md:min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-card focus:p-3">
        Skip to content
      </a>
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-card px-4 py-3 md:w-60 md:shrink-0 md:flex-col md:items-stretch md:border-r md:border-b-0 md:py-5">
        <Link href="/" className="mr-auto flex min-h-11 items-center gap-2 text-lg font-bold md:mr-0 md:mb-4">
          <ShieldCheck aria-hidden className="size-6 text-primary" /> GovernLens
        </Link>
        <nav aria-label="Main" className="order-last flex w-full gap-1 md:order-none md:flex-col">
          {NAV.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-semibold text-muted hover:bg-canvas aria-[current=page]:bg-tint aria-[current=page]:text-primary"
            >
              <Icon aria-hidden className="size-5" /> {label}
            </Link>
          ))}
        </nav>
        <div className="md:mt-auto">
          {user && <p className="hidden truncate px-3 pb-2 text-xs text-muted md:block">{user.email}</p>}
          <Button variant="quiet" onClick={signOut} className="md:w-full md:justify-start">
            <LogOut aria-hidden className="size-5" /> Sign out
          </Button>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 sm:px-8 sm:py-8">
        {children}
      </main>
    </div>
  );
}
