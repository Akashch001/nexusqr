// =============================================================================
// QR CODE PRESET TEMPLATE
// =============================================================================
// Copy this file to create a new preset. Save as presets/YourPresetName.js
// Then add it to src/lib/presets.ts to register it.
//
// Run: pnpm run dev to test your preset in the browser.
// =============================================================================

import { Module } from "qrframe";
// import { getSeededRand } from "qrframe"; // For seeded randomness

// -----------------------------------------------------------------------------
// PARAMETER SCHEMA
// Defines the UI controls shown in the editor.
// -----------------------------------------------------------------------------
export const paramsSchema = {
  // --- Basic visual params ---
  Margin: {
    type: "number",
    min: 0,
    max: 20,
    step: 0.5,
    default: 4,
  },
  Foreground: {
    type: "color",
    default: "#000000",
  },
  Background: {
    type: "color",
    default: "#ffffff",
  },

  // --- Module styling ---
  ModuleSize: {
    type: "number",
    label: "Module size", // Optional: custom label
    min: 0.3,
    max: 2,
    step: 0.1,
    default: 1,
  },
  CornerRadius: {
    type: "number",
    min: 0,
    max: 1,
    step: 0.05,
    default: 0,
  },

  // --- Finder pattern style ---
  FinderStyle: {
    type: "select",
    options: ["Square", "Circle", "Rounded", "Custom"],
    default: "Square",
  },

  // --- Logo support ---
  Logo: {
    type: "file",
    accept: ".jpeg,.jpg,.png,.svg",
    default: null,
  },
  LogoSize: {
    type: "number",
    min: 0,
    max: 0.5,
    step: 0.05,
    default: 0.2,
  },
  ShowDataBehindLogo: {
    type: "boolean",
    default: false,
  },

  // --- Advanced: array parameter example ---
  // Colors: {
  //   type: "array",
  //   props: {
  //     type: "color",
  //     default: "#ff0000",
  //   },
  //   resizable: true,
  //   defaultLength: 3,
  //   default: ["#ff0000", "#00ff00", "#0000ff"],
  // },
};

// -----------------------------------------------------------------------------
// RENDER FUNCTION (SVG)
// Returns an SVG string. Runs in a Web Worker with 5s timeout.
// -----------------------------------------------------------------------------
export async function renderSVG(qr, params) {
  // --- Extract parameters ---
  const rowLen = qr.version * 4 + 17;
  const margin = params.Margin;
  const fg = params.Foreground;
  const bg = params.Background;
  const moduleSize = params.ModuleSize;
  const cornerRadius = params.CornerRadius * moduleSize / 2;
  const offset = (1 - moduleSize) / 2;

  // Logo calculations
  const file = params.Logo;
  const logoRatio = params.LogoSize;
  const showLogoData = params.ShowDataBehindLogo;

  const size = rowLen + 2 * margin;
  const logoInner = file && !showLogoData
    ? Math.floor(((1 - logoRatio) * size) / 2 - margin)
    : -1;
  const logoUpper = file && !showLogoData
    ? rowLen - logoInner
    : -1;

  // --- Build SVG ---
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-margin} ${-margin} ${size} ${size}">`;

  // Background
  svg += `<rect x="${-margin}" y="${-margin}" width="${size}" height="${size}" fill="${bg}"/>`;

  // Module drawing function
  const fmt = (n) => n.toFixed(2).replace(/\.00$/, "");
  const drawModule = (x, y, radius) => {
    const xPos = fmt(x + offset);
    const yPos = fmt(y + offset);
    const modSize = fmt(moduleSize);
    const rad = fmt(radius);

    if (radius > 0) {
      // Rounded rect path
      return `M${xPos},${fmt(yPos + radius)}`
        + `h${fmt(moduleSize - 2 * radius)}`
        + `a${rad},${rad} 0,0,1 ${rad},${rad}`
        + `v${fmt(moduleSize - 2 * radius)}`
        + `a${rad},${rad} 0,0,1 -${rad},${rad}`
        + `h-${fmt(moduleSize - 2 * radius)}`
        + `a${rad},${rad} 0,0,1 -${rad},-${rad}`
        + `v-${fmt(moduleSize - 2 * radius)}`
        + `a${rad},${rad} 0,0,1 ${rad},-${rad}z`;
    } else {
      // Sharp square
      return `M${xPos},${yPos}h${modSize}v${modSize}h-${modSize}z`;
    }
  };

  // --- Draw data modules ---
  svg += `<path fill="${fg}" d="`;

  for (let y = 0; y < rowLen; y++) {
    for (let x = 0; x < rowLen; x++) {
      // Skip logo area
      if (logoInner >= 0 && x >= logoInner && y >= logoInner && x < logoUpper && y < logoUpper) {
        continue;
      }

      const module = qr.matrix[y * rowLen + x];

      // Skip if not "on"
      if (!(module & Module.ON)) continue;

      // Skip finder patterns (we'll draw them separately)
      if (module & Module.FINDER) continue;

      // Draw module
      svg += drawModule(x, y, cornerRadius);
    }
  }

  svg += `"/>`;

  // --- Draw finder patterns (3 corners) ---
  const finderPositions = [
    [0, 0],
    [rowLen - 7, 0],
    [0, rowLen - 7],
  ];

  for (const [fx, fy] of finderPositions) {
    const style = params.FinderStyle;

    if (style === "Square") {
      // Classic 3-ring finder
      svg += `<path fill="${fg}" d="`;
      svg += `M${fx},${fy}h7v7h-7z`;           // Outer
      svg += `M${fx+1},${fy+1}h5v5h-5z`;       // Inner (light)
      svg += `M${fx+2},${fy+2}h3v3h-3z`;       // Center
      svg += `"/>`;
    } else if (style === "Circle") {
      // Circular finder
      const cx = fx + 3.5;
      const cy = fy + 3.5;
      svg += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${fg}"/>`;
      svg += `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${bg}"/>`;
      svg += `<circle cx="${cx}" cy="${cy}" r="1.5" fill="${fg}"/>`;
    } else if (style === "Rounded") {
      // Rounded square finder
      const r = 1.5;
      const drawRounded = (x, y, w, r) => {
        return `M${fmt(x+r)},${fmt(y)}h${fmt(w-2*r)}a${r},${r} 0,0,1 ${r},${r}v${fmt(w-2*r)}a${r},${r} 0,0,1 -${r},${r}h-${fmt(w-2*r)}a${r},${r} 0,0,1 -${r},-${r}v-${fmt(w-2*r)}a${r},${r} 0,0,1 ${r},-${r}`;
      };
      svg += `<path fill="${fg}" d="${drawRounded(fx, fy, 7, 2)}${drawRounded(fx+1, fy+1, 5, 1.5)}${drawRounded(fx+2, fy+2, 3, 0.5)}"/>`;
    }
    // "Custom" style - extend as needed
  }

  // --- Draw alignment patterns (for version >= 2) ---
  if (qr.version >= 2) {
    // Alignment pattern positions (simplified - real QR uses specific positions)
    // This is a placeholder - real implementation needs proper alignment positions
    const alignPositions = getAlignmentPositions(qr.version);
    for (const [ax, ay] of alignPositions) {
      // Skip if overlaps finder
      if ((ax < 9 && ay < 9) || (ax > rowLen - 9 && ay < 9) || (ax < 9 && ay > rowLen - 9)) continue;

      svg += `<path fill="${fg}" d="`;
      svg += `M${ax},${ay}h5v5h-5z`;           // Outer
      svg += `M${ax+1},${ay+1}h3v3h-3z`;       // Inner (light)
      svg += `M${ax+2},${ay+2}h1v1h-1z`;       // Center
      svg += `"/>`;
    }
  }

  // --- Draw logo if provided ---
  if (file != null) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const b64 = btoa(Array.from(bytes, (byte) => String.fromCodePoint(byte)).join(""));
    const logoSize = fmt(logoRatio * size);
    const logoOffset = fmt(((1 - logoRatio) * size) / 2 - margin);
    svg += `<image x="${logoOffset}" y="${logoOffset}" width="${logoSize}" height="${logoSize}" href="data:${file.type};base64,${b64}"/>`;
  }

  svg += `</svg>`;
  return svg;
}

// -----------------------------------------------------------------------------
// HELPER: Get alignment pattern positions for a given version
// Simplified - real QR codes have specific alignment positions per version
// -----------------------------------------------------------------------------
function getAlignmentPositions(version) {
  if (version < 2) return [];

  // This is a simplified version. Real alignment positions are defined by QR spec.
  // For a complete implementation, see the QR code specification.
  const positions = [];
  const rowLen = version * 4 + 17;

  // Standard positions for version 2+
  const coords = [6, rowLen - 7];
  for (const x of coords) {
    for (const y of coords) {
      positions.push([x - 2, y - 2]); // Center of 5x5 alignment pattern
    }
  }

  return positions;
}

// -----------------------------------------------------------------------------
// ALTERNATIVE: Canvas rendering (for complex effects)
// Uncomment and implement if you need Canvas API
// -----------------------------------------------------------------------------
//
// export async function renderCanvas(qr, params, canvas) {
//   const ctx = canvas.getContext("2d");
//   const rowLen = qr.version * 4 + 17;
//   const margin = params.Margin;
//   const unit = 10; // pixels per module
//
//   canvas.width = (rowLen + 2 * margin) * unit;
//   canvas.height = canvas.width;
//
//   ctx.fillStyle = params.Background;
//   ctx.fillRect(0, 0, canvas.width, canvas.height);
//
//   ctx.fillStyle = params.Foreground;
//
//   for (let y = 0; y < rowLen; y++) {
//     for (let x = 0; x < rowLen; x++) {
//       const module = qr.matrix[y * rowLen + x];
//       if (module & Module.ON) {
//         ctx.fillRect(
//           (x + margin) * unit,
//           (y + margin) * unit,
//           unit,
//           unit
//         );
//       }
//     }
//   }
// }

// =============================================================================
// REGISTRATION INSTRUCTIONS
// =============================================================================
//
// 1. Save this file as: presets/YourPresetName.js
//
// 2. Add to src/lib/presets.ts:
//    import YourPresetName from "../../presets/YourPresetName?raw";
//    export const PRESET_CODE = {
//      ...existing,
//      YourPresetName,
//    };
//
// 3. Run: pnpm run dev
//
// 4. Select your preset from the dropdown in the UI.
// =============================================================================