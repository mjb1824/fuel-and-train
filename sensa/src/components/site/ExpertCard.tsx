import Link from "next/link";
import { OrganicArt } from "@/components/ui/Art";
import { Badge } from "@/components/ui/Badge";
import type { ExpertRow } from "@/lib/services/admin";

export function ExpertCard({ expert }: { expert: ExpertRow }) {
  const verified = expert.credentials.filter((c) => c.verified);
  return (
    <article className="group relative overflow-hidden rounded-[var(--radius-card)] border border-line/70 bg-white shadow-[var(--shadow-soft)]">
      <div className="relative aspect-[4/3]">
        <OrganicArt theme={expert.theme} seed={expert.slug.length} variant="arches" />
        <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs text-muted">Portrait placeholder</span>
      </div>
      <div className="p-5">
        <p className="eyebrow">{expert.specialty}</p>
        <h3 className="mt-1 font-display text-2xl text-aubergine">
          <Link href={`/experts/${expert.slug}`} className="after:absolute after:inset-0">{expert.name}</Link>
        </h3>
        <p className="mt-1 text-sm text-muted">{expert.title}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {expert.isPlaceholder && <Badge tone="warn">Placeholder</Badge>}
          {verified.length > 0 ? <Badge tone="sage">{verified.length} verified credential{verified.length > 1 ? "s" : ""}</Badge> : <Badge>Credentials not yet verified</Badge>}
        </div>
      </div>
    </article>
  );
}
