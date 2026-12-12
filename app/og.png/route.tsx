import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

// Built once per deploy into a static /og.png (kept as code so the repo stays text-only).
export const dynamic = "force-static";

const PILLS = ["AI", "Dev tools", "Web", "DevOps", "Security", "Self-hosted"];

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
          color: "#edeef2",
          fontFamily: "sans-serif",
          backgroundColor: "#08090c",
          backgroundImage:
            "radial-gradient(circle at 50% -10%, rgba(139,123,255,0.45), rgba(8,9,12,0) 60%), linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 56px 56px, 56px 56px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 38, fontWeight: 700 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "linear-gradient(135deg, #8b7bff, #5eead4)",
            }}
          >
            <svg viewBox="0 0 24 24" width="38" height="38">
              <path d="M2 12h4l3-8 6 16 3-8h4" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3, maxWidth: 980 }}>{SITE_TAGLINE}</div>
          <div style={{ display: "flex", gap: 12 }}>
            {PILLS.map((p) => (
              <div
                key={p}
                style={{
                  display: "flex",
                  fontSize: 26,
                  color: "#c4c7d1",
                  padding: "8px 20px",
                  borderRadius: 999,
                  border: "1px solid rgba(255,255,255,0.18)",
                  background: "rgba(255,255,255,0.04)",
                }}
              >
                {p}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
