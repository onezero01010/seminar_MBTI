import type { CharacterId, Palette } from "./options";

const LINE = "#5b4b45";
const SKIN = "#f6d8bf";
const CHEEK = "#f2a7a0";
const HEART = "#e8737a";
const PEACH = "#e9a980";

function face(cx: number, cy: number, scale = 1) {
  const s = (n: number) => n * scale;
  return `
    <path d="M${cx - s(20)} ${cy} q${s(7)} ${s(-7)} ${s(14)} 0" fill="none" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>
    <path d="M${cx + s(6)} ${cy} q${s(7)} ${s(-7)} ${s(14)} 0" fill="none" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="${cx - s(25)}" cy="${cy + s(14)}" r="${s(7)}" fill="${CHEEK}" opacity="0.75"/>
    <circle cx="${cx + s(25)}" cy="${cy + s(14)}" r="${s(7)}" fill="${CHEEK}" opacity="0.75"/>
    <path d="M${cx - s(10)} ${cy + s(16)} q${s(10)} ${s(9)} ${s(20)} 0" fill="none" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>`;
}

function walk(p: Palette) {
  return `
    <ellipse cx="200" cy="362" rx="132" ry="13" fill="${LINE}" opacity="0.12"/>
    <path d="M200 92 C188 80 170 86 172 102 C174 116 200 128 200 128 C200 128 226 116 228 102 C230 86 212 80 200 92 Z" fill="${HEART}"/>
    <rect x="115" y="292" width="20" height="62" rx="10" fill="${LINE}"/>
    <rect x="147" y="292" width="20" height="62" rx="10" fill="${LINE}"/>
    <rect x="236" y="300" width="18" height="54" rx="9" fill="${LINE}"/>
    <rect x="266" y="300" width="18" height="54" rx="9" fill="${LINE}"/>
    <path d="M178 222 Q192 244 200 254" fill="none" stroke="${p.deep}" stroke-width="20" stroke-linecap="round"/>
    <path d="M224 234 Q210 248 200 254" fill="none" stroke="${PEACH}" stroke-width="18" stroke-linecap="round"/>
    <path d="M92 304 Q92 192 141 182 Q190 192 190 304 Z" fill="${p.deep}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M216 310 Q216 208 260 199 Q304 208 304 310 Z" fill="${PEACH}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="200" cy="255" r="13" fill="${SKIN}" stroke="${LINE}" stroke-width="4"/>
    <circle cx="141" cy="128" r="48" fill="${SKIN}" stroke="${LINE}" stroke-width="5"/>
    <circle cx="260" cy="150" r="42" fill="${SKIN}" stroke="${LINE}" stroke-width="5"/>
    ${face(141, 128)}
    ${face(260, 150, 0.88)}`;
}

function hands(p: Palette) {
  const hand = `
    <path d="M150 316 L202 316 L202 364 L138 364 Z" fill="${p.deep}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M198 326 C122 328 66 284 62 220 C59 172 86 136 118 130 C140 126 154 142 149 162 C141 194 128 216 132 246 C137 280 164 296 198 298 Z"
      fill="${SKIN}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M86 206 Q96 212 108 208" fill="none" stroke="${LINE}" stroke-width="4" stroke-linecap="round" opacity="0.5"/>
    <path d="M82 238 Q93 246 106 242" fill="none" stroke="${LINE}" stroke-width="4" stroke-linecap="round" opacity="0.5"/>`;
  return `
    <path d="M200 266 C148 234 136 198 156 178 C176 160 196 170 200 188 C204 170 224 160 244 178 C264 198 252 234 200 266 Z"
      fill="${HEART}" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <ellipse cx="176" cy="196" rx="10" ry="7" fill="#ffffff" opacity="0.7" transform="rotate(-30 176 196)"/>
    <g>${hand}</g>
    <g transform="translate(400 0) scale(-1 1)">${hand}</g>
    ${sparkle(110, 74, 14)}
    ${sparkle(296, 60, 18)}
    ${sparkle(200, 108, 9)}`;
}

function sprout() {
  return `
    <ellipse cx="200" cy="364" rx="120" ry="12" fill="${LINE}" opacity="0.12"/>
    <path d="M200 300 C198 262 194 236 200 196" fill="none" stroke="#6fa65f" stroke-width="11" stroke-linecap="round"/>
    <path d="M198 222 C150 222 116 194 108 154 C154 148 192 174 198 222 Z" fill="#8cc27a" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M202 204 C244 198 280 166 288 122 C240 120 208 154 202 204 Z" fill="#a9d596" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M128 168 Q160 184 188 214" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>
    <path d="M272 136 Q240 160 212 196" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>
    <path d="M78 352 C84 296 140 276 200 276 C260 276 316 296 322 352 Z" fill="#c29470" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="180" cy="316" r="6" fill="${LINE}"/>
    <circle cx="220" cy="316" r="6" fill="${LINE}"/>
    <circle cx="164" cy="332" r="8" fill="${CHEEK}" opacity="0.8"/>
    <circle cx="236" cy="332" r="8" fill="${CHEEK}" opacity="0.8"/>
    <path d="M190 330 q10 9 20 0" fill="none" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>
    ${sparkle(110, 120, 12)}
    ${sparkle(300, 220, 10)}`;
}

function sparkle(x: number, y: number, r: number) {
  return `<path d="M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r}
    Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z" fill="#f3c75f"/>`;
}

/** 캐릭터 SVG 문서 (400×400). "캐릭터 없이"는 null. */
export function characterSvg(id: CharacterId, palette: Palette): string | null {
  const body = id === "walk" ? walk(palette) : id === "hands" ? hands(palette) : id === "sprout" ? sprout() : null;
  if (!body) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">${body}</svg>`;
}

export function characterDataUrl(id: CharacterId, palette: Palette): string | null {
  const svg = characterSvg(id, palette);
  return svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : null;
}
