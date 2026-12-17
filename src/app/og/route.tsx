import { ImageResponse } from "next/og";

// Fallback social sharing image (used when no image is set in Admin → SEO).
// Served as a plain route instead of the `opengraph-image` file convention, because that
// convention overrides every page's own og:image (product and category photos).
const size = { width: 1200, height: 630 };

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "linear-gradient(to right, #bfdcf5 50%, #ffc9a0 50%)", color: "#2a0f1a" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="88" height="88" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#7d1230" /><rect x="14" y="11" width="16" height="42" rx="3" fill="#bfdcf5" /><rect x="33" y="35" width="17" height="18" rx="3" fill="#ffc9a0" /></svg>
          <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: -2 }}>Electro Lamyae</div>
        </div>
        <div style={{ display: "flex", fontSize: 82, fontWeight: 700, letterSpacing: -3, lineHeight: 1.1, maxWidth: 1000 }}>Lequel des deux ? Comparez, puis choisissez.</div>
        <div style={{ fontSize: 30 }}>Livraison partout au Maroc, paiement à la livraison</div>
      </div>
    ),
    size,
  );
}
