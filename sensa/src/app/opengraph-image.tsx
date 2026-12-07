import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";

export const alt = `${brand.name} — ${brand.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: brand.colors.ivory, padding: 72 }}>
        <div style={{ fontSize: 40, letterSpacing: 12, color: brand.colors.aubergine }}>{brand.name}</div>
        <div style={{ display: "flex", fontSize: 72, color: brand.colors.aubergine, maxWidth: 900, lineHeight: 1.05 }}>{brand.tagline}</div>
        <div style={{ display: "flex", gap: 16 }}>
          {[brand.colors.lavender, brand.colors.terracotta, brand.colors.sage, brand.colors.plum].map((c) => <div key={c} style={{ width: 64, height: 64, borderRadius: 32, background: c }} />)}
        </div>
      </div>
    ),
    size,
  );
}
