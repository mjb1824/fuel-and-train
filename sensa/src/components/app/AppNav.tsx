"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";

export interface NavItem { href: string; label: string; icon: keyof typeof icons }

const icons = {
  today: "M12 4v2m0 12v2m8-8h-2M6 12H4m12.95-4.95-1.41 1.41M8.46 15.54l-1.41 1.41m0-9.9 1.41 1.41m7.08 7.08 1.41 1.41M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  journey: "M4 18c4 0 4-12 8-12s4 12 8 12M4 18h.01M20 18h.01",
  explore: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm3.5 5.5-2 5-5 2 2-5 5-2Z",
  saved: "M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  admin: "M4 6h16M4 12h16M4 18h10",
  routines: "M5 6h14M5 12h14M5 18h9",
  progress: "M5 19V11m7 8V5m7 14v-6",
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={icons[name]} />
    </svg>
  );
}

function isActive(pathname: string, href: string, root: string) {
  return href === root ? pathname === root : pathname === href || pathname.startsWith(`${href}/`);
}

export function SideNav({ items, extra, root }: { items: NavItem[]; extra?: NavItem[]; root: string }) {
  const pathname = usePathname();
  const render = (list: NavItem[]) =>
    list.map((n) => {
      const active = isActive(pathname, n.href, root);
      return (
        <li key={n.href}>
          <Link href={n.href} aria-current={active ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] transition", active ? "bg-aubergine text-white" : "text-ink hover:bg-cream")}>
            <Icon name={n.icon} />{n.label}
          </Link>
        </li>
      );
    });
  return (
    <nav aria-label="App">
      <ul className="grid gap-1">{render(items)}</ul>
      {extra && extra.length > 0 && <ul className="mt-6 grid gap-1 border-t border-line pt-6">{render(extra)}</ul>}
    </nav>
  );
}

export function BottomNav({ items, root }: { items: NavItem[]; root: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid max-w-lg" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((n) => {
          const active = isActive(pathname, n.href, root);
          return (
            <li key={n.href}>
              <Link href={n.href} aria-current={active ? "page" : undefined}
                className={cn("flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-aubergine" : "text-muted")}>
                <span className={cn("grid h-7 w-12 place-items-center rounded-full", active && "bg-lavender-soft")}><Icon name={n.icon} /></span>
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
