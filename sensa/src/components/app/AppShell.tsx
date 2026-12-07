import { Logo } from "@/components/site/Logo";
import { BottomNav, SideNav, type NavItem } from "./AppNav";
import { signOutAction } from "@/app/actions/auth";

export function AppShell({ children, items, extra = [], root, label }: { children: React.ReactNode; items: NavItem[]; extra?: NavItem[]; root: string; label?: string }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-ivory px-5 py-6 lg:flex">
        <Logo href={root} />
        {label && <p className="mt-2 px-1 text-xs font-semibold uppercase tracking-[0.14em] text-plum">{label}</p>}
        <div className="mt-10 flex-1 overflow-y-auto"><SideNav items={items} extra={extra} root={root} /></div>
        <form action={signOutAction}><button className="w-full rounded-2xl px-4 py-3 text-left text-sm text-muted hover:bg-cream">Sign out</button></form>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between border-b border-line px-5 py-3 lg:hidden">
          <Logo href={root} />
          <form action={signOutAction}><button className="min-h-11 px-2 text-sm text-muted">Sign out</button></form>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5 pb-28 pt-8 sm:px-8 lg:pb-16">{children}</main>
      </div>
      <BottomNav items={items} root={root} />
    </div>
  );
}

export function PageTitle({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: React.ReactNode }) {
  return (
    <div className="mb-8">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="mt-1 text-4xl text-aubergine sm:text-5xl">{title}</h1>
      {intro && <div className="mt-3 max-w-2xl text-muted">{intro}</div>}
    </div>
  );
}
