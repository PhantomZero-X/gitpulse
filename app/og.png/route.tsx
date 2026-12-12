import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

// Built once per deploy into a static /og.png (kept as code so the repo stays text-only).
export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #0b0c10 0%, #17122e 60%, #2a1a5e 100%)",
          color: "#f4f4f6",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 40, fontWeight: 700 }}>
          <svg viewBox="0 0 24 24" width="56" height="56">
            <path d="M2 12h4l3-8 6 16 3-8h4" fill="none" stroke="#a78bfa" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>{SITE_TAGLINE}</div>
          <div style={{ fontSize: 32, color: "#b9b6c8" }}>Real-time GitHub trends · AI · Dev tools · Web · DevOps · Every language</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
