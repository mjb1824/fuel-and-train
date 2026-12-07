export function Faq({ items }: { items: { q: string; a: React.ReactNode }[] }) {
  return (
    <div className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-white">
      {items.map((item) => (
        <details key={item.q} className="group px-6 py-5">
          <summary className="flex items-center justify-between gap-4 text-left text-base font-medium text-ink">
            {item.q}
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-cream text-aubergine transition group-open:rotate-45">+</span>
          </summary>
          <div className="mt-3 max-w-3xl text-muted">{item.a}</div>
        </details>
      ))}
    </div>
  );
}
