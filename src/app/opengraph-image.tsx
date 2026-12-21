import { ImageResponse } from "next/og";

export const alt = "Filmtwine: movie suggestions matched to your taste";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The same two-strand mark as the logo, drawn inline so the share card never depends on a file.
function Mark({ px }: { px: number }) {
  return (
    <svg width={px} height={px} viewBox="0 0 64 64">
      <rect width="64" height="64" rx="15" fill="#241a45" />
      <g fill="#ffffff" fillOpacity={0.22}>
        {[10, 22, 34, 46].map((y) => (
          <g key={y}>
            <rect x="6" y={y} width="3" height="5" rx="1" />
            <rect x="55" y={y} width="3" height="5" rx="1" />
          </g>
        ))}
      </g>
      <g fill="none" strokeLinecap="round">
        <path d="M24 8C24 20 40 20 40 32" stroke="#ffffff" strokeWidth="5" />
        <path d="M40 8C40 20 24 20 24 32" stroke="#241a45" strokeWidth="9" />
        <path d="M40 8C40 20 24 20 24 32" stroke="#a78bfa" strokeWidth="5" />
        <path d="M40 32C40 44 24 44 24 56" stroke="#a78bfa" strokeWidth="5" />
        <path d="M24 32C24 44 40 44 40 56" stroke="#241a45" strokeWidth="9" />
        <path d="M24 32C24 44 40 44 40 56" stroke="#ffffff" strokeWidth="5" />
      </g>
    </svg>
  );
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 96, background: "linear-gradient(135deg, #0b0b12 0%, #1b1530 55%, #2a1b4d 100%)", color: "white" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          <Mark px={150} />
          <div style={{ display: "flex", fontSize: 128, fontWeight: 800, letterSpacing: -4 }}>
            <span>FILM</span>
            <span style={{ color: "#a78bfa" }}>TWINE</span>
          </div>
        </div>
        <div style={{ marginTop: 40, fontSize: 44, color: "#e5e7eb", maxWidth: 900 }}>Tell us what you feel like watching. Get movies picked for your taste.</div>
        <div style={{ marginTop: 40, display: "flex", gap: 16, fontSize: 28, color: "#c4b5fd" }}>
          <span>Trailers</span><span>·</span><span>Ratings</span><span>·</span><span>Watchlist</span>
        </div>
      </div>
    ),
    size
  );
}
