export interface SvgLayerInfo {
  id: string;
  label: string;
  visible: boolean;
  primaryColor: string;
}

export interface SvgTextItem {
  index: number;
  text: string;
}

export const DEFAULT_BATSHIELD_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 560" width="960" height="560">
  <rect width="960" height="560" fill="#0B0F17" />
  <g id="layer_grid" data-layer-name="01. Engineering Coordinate Grid">
    <path d="M0 80 H960 M0 160 H960 M0 240 H960 M0 320 H960 M0 400 H960 M0 480 H960" stroke="#1E293B" stroke-width="1" />
    <path d="M120 0 V560 M240 0 V560 M360 0 V560 M480 0 V560 M600 0 V560 M720 0 V560 M840 0 V560" stroke="#1E293B" stroke-width="1" />
    <text x="36" y="44" fill="#94A3B8" font-family="monospace" font-size="14" font-weight="600">B.A.T.S.H.I.E.L.D. — DUAL-TIER PROTECTION ARCHITECTURE</text>
  </g>
  <g id="layer_power_bus" data-layer-name="02. Charger &amp; Battery Power Bus">
    <rect x="48" y="190" width="170" height="140" rx="8" fill="#111827" stroke="#38BDF8" stroke-width="2" />
    <text x="133" y="252" text-anchor="middle" fill="#E2E8F0" font-family="sans-serif" font-size="15" font-weight="700">AC/DC CHARGER</text>
    <text x="133" y="276" text-anchor="middle" fill="#94A3B8" font-family="monospace" font-size="12">Toto / Home Inverter</text>
    <rect x="742" y="175" width="170" height="170" rx="8" fill="#111827" stroke="#38BDF8" stroke-width="2" />
    <text x="827" y="252" text-anchor="middle" fill="#E2E8F0" font-family="sans-serif" font-size="15" font-weight="700">BATTERY PACK</text>
    <text x="827" y="276" text-anchor="middle" fill="#94A3B8" font-family="monospace" font-size="12">Overnight Charging</text>
    <path d="M218 240 H330 M490 240 H560 M670 240 H742" stroke="#38BDF8" stroke-width="4" fill="none" />
  </g>
  <g id="layer_relay_cutoff" data-layer-name="03. Active Relay Cutoff Stage">
    <rect x="330" y="185" width="160" height="110" rx="8" fill="#162032" stroke="#F59E0B" stroke-width="2.5" />
    <text x="410" y="232" text-anchor="middle" fill="#FDE68A" font-family="sans-serif" font-size="14" font-weight="700">ACTIVE RELAY</text>
    <text x="410" y="254" text-anchor="middle" fill="#CBD5E1" font-family="monospace" font-size="11">Tier 1 Smart Cutoff</text>
    <circle cx="410" cy="276" r="6" fill="#F59E0B" />
  </g>
  <g id="layer_bimetallic" data-layer-name="04. 60°C Bi-Metallic Fail-Safe">
    <rect x="560" y="185" width="110" height="110" rx="8" fill="#1F1720" stroke="#EF4444" stroke-width="2.5" />
    <text x="615" y="226" text-anchor="middle" fill="#FCA5A5" font-family="sans-serif" font-size="13" font-weight="700">60°C SWITCH</text>
    <text x="615" y="248" text-anchor="middle" fill="#FECACA" font-family="monospace" font-size="11">NC Bi-Metallic</text>
    <text x="615" y="268" text-anchor="middle" fill="#94A3B8" font-family="monospace" font-size="10">Tier 2 Mechanical</text>
  </g>
  <g id="layer_sensors" data-layer-name="05. Multi-Signal Sensor Array &amp; Conditioning">
    <rect x="270" y="365" width="430" height="125" rx="8" fill="#0F1A24" stroke="#10B981" stroke-width="2" />
    <text x="485" y="395" text-anchor="middle" fill="#6EE7B7" font-family="sans-serif" font-size="14" font-weight="700">MULTI-SIGNAL SENSING + PULL-UP / DIVIDER RESISTORS</text>
    <text x="330" y="432" text-anchor="middle" fill="#E2E8F0" font-family="monospace" font-size="12">Temperature</text>
    <text x="430" y="432" text-anchor="middle" fill="#E2E8F0" font-family="monospace" font-size="12">Current</text>
    <text x="530" y="432" text-anchor="middle" fill="#E2E8F0" font-family="monospace" font-size="12">Gas Venting</text>
    <text x="635" y="432" text-anchor="middle" fill="#E2E8F0" font-family="monospace" font-size="12">Casing Stress</text>
    <path d="M410 365 V295 M790 345 V425 H700" stroke="#10B981" stroke-width="2" stroke-dasharray="5 4" fill="none" />
  </g>
  <g id="layer_telemetry" data-layer-name="06. Desktop Telemetry &amp; Privacy Boundary">
    <rect x="330" y="68" width="340" height="72" rx="8" fill="#111827" stroke="#6366F1" stroke-width="2" />
    <text x="500" y="99" text-anchor="middle" fill="#C7D2FE" font-family="sans-serif" font-size="14" font-weight="700">DESKTOP TELEMETRY VIEW</text>
    <text x="500" y="121" text-anchor="middle" fill="#94A3B8" font-family="monospace" font-size="11">Clear Status · Internal Thresholds Private</text>
    <path d="M410 185 V140" stroke="#6366F1" stroke-width="2" stroke-dasharray="4 4" fill="none" />
  </g>
</svg>`;

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Extracts top-level <g> layers from an SVG string using regex/DOM-safe parsing
 * that works cleanly in both browser and Node unit tests.
 */
export function extractTopLevelGroups(svgString: string): {
  layers: SvgLayerInfo[];
  texts: SvgTextItem[];
} {
  const layers: SvgLayerInfo[] = [];
  const gOpenRegex = /<g\b([^>]*)>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = gOpenRegex.exec(svgString)) !== null) {
    const attrs = match[1];
    const idMatch = /\bid=["']([^"']+)["']/i.exec(attrs);
    const nameMatch = /\bdata-layer-name=["']([^"']+)["']/i.exec(attrs);
    const styleMatch = /\bstyle=["']([^"']+)["']/i.exec(attrs);
    const dispMatch = /\bdisplay=["']([^"']+)["']/i.exec(attrs);

    const id = idMatch ? idMatch[1] : `layer_${idx + 1}`;
    const label = nameMatch
      ? nameMatch[1].replace(/&amp;/g, '&')
      : id.replace(/[_-]+/g, ' ');
    const hiddenByStyle = styleMatch ? /display\s*:\s*none/i.test(styleMatch[1]) : false;
    const hiddenByAttr = dispMatch ? dispMatch[1].toLowerCase() === 'none' : false;

    // Inspect slice until next </g> for primary stroke accent (fallback to fill)
    const nextClose = svgString.indexOf('</g>', match.index);
    const chunk = nextClose > match.index ? svgString.slice(match.index, nextClose) : '';
    const strokeMatch = /\bstroke=["'](#[0-9a-fA-F]{3,8})["']/i.exec(chunk);
    const fillMatch = /\bfill=["'](#[0-9a-fA-F]{3,8})["']/i.exec(chunk);
    const primaryColor = strokeMatch ? strokeMatch[1] : fillMatch ? fillMatch[1] : '#38BDF8';

    layers.push({
      id,
      label,
      visible: !(hiddenByStyle || hiddenByAttr),
      primaryColor,
    });
    idx += 1;
  }

  const texts: SvgTextItem[] = [];
  const textRegex = /<text\b[^>]*>([\s\S]*?)<\/text>/gi;
  let tIdx = 0;
  let tMatch: RegExpExecArray | null;
  while ((tMatch = textRegex.exec(svgString)) !== null) {
    const raw = tMatch[1].replace(/<[^>]+>/g, '').trim();
    texts.push({ index: tIdx, text: raw.replace(/&amp;/g, '&') });
    tIdx += 1;
  }

  return { layers, texts };
}

/**
 * Toggles visibility of a <g> layer identified by id (or 0-based group index fallback).
 */
export function setLayerVisibility(svgString: string, layerId: string, visible: boolean): string {
  let seen = 0;
  return svgString.replace(/<g\b([^>]*)>/gi, (full, attrs: string) => {
    const idMatch = /\bid=["']([^"']+)["']/i.exec(attrs);
    const currentId = idMatch ? idMatch[1] : `layer_${seen + 1}`;
    seen += 1;
    if (currentId !== layerId) {
      return full;
    }
    let cleaned = attrs
      .replace(/\s*display=["'][^"']*["']/gi, '')
      .replace(/\s*style=["'][^"']*["']/gi, (styleAttr) => {
        const stripped = styleAttr
          .replace(/display\s*:\s*none\s*;?/gi, '')
          .replace(/style=["']\s*["']/gi, '');
        return stripped;
      });
    if (!visible) {
      cleaned += ' display="none"';
    }
    return `<g${cleaned}>`;
  });
}

/**
 * Reorders top-level <g> blocks inside an SVG document (moving a layer up or down).
 */
export function reorderSvgLayer(
  svgString: string,
  layerId: string,
  direction: 'up' | 'down',
): string {
  // Match balanced top-level <g>...</g> blocks (non-nested top-level blocks)
  const blocks: Array<{ id: string; start: number; end: number; content: string }> = [];
  const openTag = /<g\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  let idx = 0;

  while ((m = openTag.exec(svgString)) !== null) {
    const start = m.index;
    const attrs = m[1];
    const idMatch = /\bid=["']([^"']+)["']/i.exec(attrs);
    const id = idMatch ? idMatch[1] : `layer_${idx + 1}`;
    idx += 1;

    // Find matching </g> accounting for depth
    let depth = 1;
    let cursor = openTag.lastIndex;
    const tagScan = /<\/?g\b[^>]*>/gi;
    tagScan.lastIndex = cursor;
    let tm: RegExpExecArray | null;
    let end = -1;
    while ((tm = tagScan.exec(svgString)) !== null) {
      if (tm[0].startsWith('</')) {
        depth -= 1;
      } else if (!tm[0].endsWith('/>')) {
        depth += 1;
      }
      if (depth === 0) {
        end = tm.index + tm[0].length;
        openTag.lastIndex = end;
        break;
      }
    }
    if (end !== -1) {
      blocks.push({ id, start, end, content: svgString.slice(start, end) });
    }
  }

  const currentIdx = blocks.findIndex((b) => b.id === layerId);
  if (currentIdx === -1) return svgString;
  const targetIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
  if (targetIdx < 0 || targetIdx >= blocks.length) return svgString;

  // Swap the two blocks in place
  const a = Math.min(currentIdx, targetIdx);
  const b = Math.max(currentIdx, targetIdx);
  const blockA = blocks[a];
  const blockB = blocks[b];

  return (
    svgString.slice(0, blockA.start) +
    blockB.content +
    svgString.slice(blockA.end, blockB.start) +
    blockA.content +
    svgString.slice(blockB.end)
  );
}

/**
 * Updates the Nth <text> node's content cleanly.
 */
export function updateSvgTextContent(svgString: string, textIndex: number, nextText: string): string {
  let current = 0;
  return svgString.replace(/<text\b([^>]*)>([\s\S]*?)<\/text>/gi, (full, attrs: string) => {
    const idx = current;
    current += 1;
    if (idx !== textIndex) return full;
    return `<text${attrs}>${escapeXmlText(nextText)}</text>`;
  });
}

/**
 * Restyles the stroke or accent color inside a <g> layer.
 */
export function recolorSvgLayer(
  svgString: string,
  layerId: string,
  previousColor: string,
  nextColor: string,
): string {
  if (!/^#[0-9a-fA-F]{3,8}$/.test(nextColor)) {
    return svgString;
  }
  let seen = 0;
  const openTag = /<g\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = openTag.exec(svgString)) !== null) {
    const attrs = m[1];
    const idMatch = /\bid=["']([^"']+)["']/i.exec(attrs);
    const id = idMatch ? idMatch[1] : `layer_${seen + 1}`;
    seen += 1;
    if (id === layerId) {
      const start = m.index;
      const closeIdx = svgString.indexOf('</g>', start);
      if (closeIdx === -1) return svgString;
      const block = svgString.slice(start, closeIdx + 4);
      const safePrev = previousColor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const updatedBlock = block.replace(
        new RegExp(`(stroke|fill)=["']${safePrev}["']`, 'gi'),
        `$1="${escapeXmlAttr(nextColor)}"`,
      );
      return svgString.slice(0, start) + updatedBlock + svgString.slice(closeIdx + 4);
    }
  }
  return svgString;
}
