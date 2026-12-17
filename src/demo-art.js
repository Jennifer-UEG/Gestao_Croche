import { Router } from "express";

const CATEGORY_MOTIFS = {
  vestido: { title: "Vestido em Crochê", accent: "#6EE7B7", secondary: "#7C3AED", shape: "dress" },
  bone: { title: "Boné / Bucket", accent: "#8B5CF6", secondary: "#339F6E", shape: "hat" },
  bebe: { title: "Linha Bebê", accent: "#6EE7B7", secondary: "#8B5CF6", shape: "baby" },
  naninha: { title: "Naninha Macia", accent: "#A78BFA", secondary: "#58D69B", shape: "naninha" },
  amigurumi: { title: "Amigurumi", accent: "#7C3AED", secondary: "#6EE7B7", shape: "amigurumi" },
  top: { title: "Top Cropped", accent: "#58D69B", secondary: "#7C3AED", shape: "top" },
  bolsa: { title: "Bolsa Artesanal", accent: "#8B5CF6", secondary: "#58D69B", shape: "bag" },
  outros: { title: "Peça Exclusiva", accent: "#3B1F6E", secondary: "#6EE7B7", shape: "yarn" },
};

function buildMotifSvg(shape, accent, secondary) {
  switch (shape) {
    case "dress":
      return `
        <path d="M165 85 L195 85 L205 135 L250 285 L110 285 L155 135 Z" fill="${accent}" opacity="0.9"/>
        <path d="M160 85 Q180 115 200 85" fill="none" stroke="#F8FAF8" stroke-width="5"/>
        <path d="M135 205 Q180 220 225 205" fill="none" stroke="${secondary}" stroke-width="6" stroke-dasharray="8 6"/>
      `;
    case "hat":
      return `
        <ellipse cx="180" cy="215" rx="95" ry="26" fill="${secondary}"/>
        <path d="M115 208 Q125 110 180 110 Q235 110 245 208 Z" fill="${accent}"/>
        <path d="M120 185 Q180 200 240 185" fill="none" stroke="#F8FAF8" stroke-width="5" stroke-dasharray="7 5"/>
      `;
    case "baby":
      return `
        <rect x="125" y="105" width="110" height="125" rx="22" fill="${accent}"/>
        <circle cx="150" cy="145" r="10" fill="#F8FAF8"/>
        <circle cx="210" cy="145" r="10" fill="#F8FAF8"/>
        <path d="M150 185 Q180 205 210 185" fill="none" stroke="${secondary}" stroke-width="6" stroke-linecap="round"/>
      `;
    case "naninha":
      return `
        <path d="M180 140 L255 255 Q180 280 105 255 Z" fill="${secondary}" opacity="0.92"/>
        <circle cx="180" cy="125" r="42" fill="${accent}"/>
        <circle cx="152" cy="90" r="16" fill="${accent}"/>
        <circle cx="208" cy="90" r="16" fill="${accent}"/>
        <circle cx="168" cy="122" r="4" fill="#F8FAF8"/>
        <circle cx="192" cy="122" r="4" fill="#F8FAF8"/>
      `;
    case "amigurumi":
      return `
        <circle cx="180" cy="215" r="52" fill="${secondary}"/>
        <circle cx="180" cy="135" r="44" fill="${accent}"/>
        <circle cx="144" cy="100" r="17" fill="${accent}"/>
        <circle cx="216" cy="100" r="17" fill="${accent}"/>
        <circle cx="165" cy="132" r="5" fill="#21332B"/>
        <circle cx="195" cy="132" r="5" fill="#21332B"/>
        <ellipse cx="180" cy="146" rx="14" ry="10" fill="#F8FAF8"/>
      `;
    case "top":
      return `
        <path d="M135 95 L135 145 L115 240 L245 240 L225 145 L225 95" fill="none" stroke="${secondary}" stroke-width="10" stroke-linecap="round"/>
        <rect x="118" y="140" width="124" height="96" rx="14" fill="${accent}"/>
        <path d="M128 175 L232 175 M128 205 L232 205" stroke="#F8FAF8" stroke-width="4" stroke-dasharray="9 6"/>
      `;
    case "bag":
      return `
        <path d="M140 135 Q180 75 220 135" fill="none" stroke="${secondary}" stroke-width="12" stroke-linecap="round"/>
        <rect x="115" y="135" width="130" height="125" rx="20" fill="${accent}"/>
        <rect x="135" y="155" width="90" height="85" rx="12" fill="none" stroke="#F8FAF8" stroke-width="4" stroke-dasharray="8 6"/>
      `;
    default:
      return `
        <circle cx="180" cy="180" r="70" fill="${accent}"/>
        <path d="M120 160 Q180 120 240 160 M115 185 Q180 145 245 185 M125 210 Q180 175 235 210" fill="none" stroke="#F8FAF8" stroke-width="5"/>
        <line x1="215" y1="95" x2="265" y2="255" stroke="${secondary}" stroke-width="9" stroke-linecap="round"/>
      `;
  }
}

export function createDemoArtRouter() {
  const router = Router();

  router.get("/:motif/:variant.svg", (req, res) => {
    const motifKey = req.params.motif.toLowerCase();
    const variant = Number(req.params.variant) || 1;
    const motif = CATEGORY_MOTIFS[motifKey] ?? CATEGORY_MOTIFS.outros;

    const bgPalette = ["#EEFBF4", "#F2ECFE", "#E9F8F1"];
    const bg = bgPalette[(variant - 1) % bgPalette.length];
    const angleLabel = variant === 1 ? "Frente" : variant === 2 ? "Detalhe do ponto" : "Acabamento";
    const rotate = variant === 2 ? "rotate(-6 180 180)" : variant === 3 ? "rotate(6 180 180)" : "";

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" width="360" height="360">
  <defs>
    <pattern id="knit" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M0 12 Q6 4 12 12 T24 12" fill="none" stroke="#3B1F6E" stroke-opacity="0.07" stroke-width="2"/>
    </pattern>
  </defs>
  <rect width="360" height="360" fill="${bg}"/>
  <rect width="360" height="360" fill="url(#knit)"/>
  <circle cx="180" cy="175" r="118" fill="#FAF8FF" stroke="${motif.secondary}" stroke-opacity="0.25" stroke-width="3"/>
  <g transform="${rotate}">
    ${buildMotifSvg(motif.shape, variant === 2 ? motif.secondary : motif.accent, variant === 2 ? motif.accent : motif.secondary)}
  </g>
  <rect x="24" y="298" width="312" height="40" rx="12" fill="#3B1F6E" fill-opacity="0.92"/>
  <text x="180" y="323" font-family="system-ui, sans-serif" font-size="14" font-weight="600" fill="#FFFFFF" text-anchor="middle">
    ${motif.title} • ${angleLabel}
  </text>
</svg>`;

    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.send(svg);
  });

  return router;
}
