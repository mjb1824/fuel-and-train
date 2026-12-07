export function DraftNotice({ kind = "content" }: { kind?: "content" | "hub" | "profile" }) {
  const text = {
    content: "This is a draft outline shown for demonstration only. It has not been written or clinically reviewed and is not medical guidance.",
    hub: "This education hub is a draft outline. Its medical sections will be written and reviewed by qualified professionals before launch.",
    profile: "Placeholder profile. This is not a real person; no credentials, affiliations or endorsements are implied.",
  }[kind];
  return (
    <div role="note" className="flex gap-3 rounded-2xl border border-terracotta/50 bg-terracotta-soft px-4 py-3 text-sm text-[#5c2b1f]">
      <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#6b3324] text-[10px] font-bold text-white">!</span>
      <p>{text}</p>
    </div>
  );
}
