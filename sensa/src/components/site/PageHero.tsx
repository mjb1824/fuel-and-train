import { Container } from "@/components/ui/Card";
import { OrganicArt } from "@/components/ui/Art";

export function PageHero({ eyebrow, title, intro, theme = "lavender", children }: { eyebrow: string; title: string; intro?: React.ReactNode; theme?: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-line/60">
      <div className="absolute inset-y-0 right-0 hidden w-1/3 opacity-70 lg:block" aria-hidden="true"><OrganicArt theme={theme} seed={title.length} variant="waves" /></div>
      <Container className="relative py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 text-5xl text-aubergine sm:text-6xl">{title}</h1>
          {intro && <div className="mt-5 text-lg text-muted">{intro}</div>}
          {children}
        </div>
      </Container>
    </section>
  );
}
