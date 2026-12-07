import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto grid min-h-[60dvh] max-w-xl place-content-center px-5 text-center">
      <p className="eyebrow">Not found</p>
      <h1 className="mt-2 text-5xl text-aubergine">This page isn’t here</h1>
      <p className="mt-3 text-muted">It may have moved, or it may not be available to your account.</p>
      <p className="mt-6"><Link href="/" className="font-medium text-plum underline">Return home</Link></p>
    </main>
  );
}
