import { Logo } from "@/components/site/Logo";
import { OrganicArt } from "@/components/ui/Art";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-8 sm:px-12">
        <Logo />
        <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">{children}</main>
      </div>
      <div className="relative hidden lg:block" aria-hidden="true">
        <OrganicArt theme="plum" seed={4} variant="waves" />
      </div>
    </div>
  );
}
