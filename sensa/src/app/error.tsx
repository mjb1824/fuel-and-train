"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="mx-auto grid min-h-[60dvh] max-w-xl place-content-center px-5 text-center">
      <h1 className="text-5xl text-aubergine">Something went wrong</h1>
      <p className="mt-3 text-muted">Nothing you did caused this. Please try again.</p>
      <button onClick={reset} className="mx-auto mt-6 min-h-11 rounded-full bg-aubergine px-5 text-sm font-semibold text-white">Try again</button>
    </main>
  );
}
