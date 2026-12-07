import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PageViewBeacon } from "@/components/site/PageViewBeacon";
import { getSession } from "@/lib/auth/session";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <>
      <SiteHeader session={session} />
      <main id="main">{children}</main>
      <SiteFooter />
      <PageViewBeacon />
    </>
  );
}
