# QR Code Quick Reference

## Project: qrframe

A code-based QR code generator using SolidJS + `furious-qr`.

## Core Types

### InputQr (Configuration)
```typescript
{
  text: string;           // Data to encode
  minVersion: number;     // 1-40 (default: 1)
  exactVersion: boolean;  // Use exact version (default: false)
  minEcl: 0|1|2|3;        // L|M|Q|H (default: 0)
  exactEcl: boolean;      // Use exact ECL (default: false)
  encoder: "Byte"|"Alphanumeric"|"Numeric"|"Multi-segment";
  mask: -1|0-7;           // -1 = auto (default: 2)
}
```

### OutputQr (Generated QR)
```typescript
{
  text: string;
  version: number;        // 1-40
  ecl: 0|1|2|3;
  mask: 0-7;
  matrix: Uint8Array;     // Size: (version*4+17)²
}
```

## Module Matrix

```javascript
const rowLen = version * 4 + 17;
const module = matrix[y * rowLen + x];

// Flags (bitwise)
Module.ON        = 1  // Dark module
Module.DATA      = 2  // Data module
Module.FINDER    = 4  // Finder pattern
Module.ALIGNMENT = 8  // Alignment pattern
Module.TIMING    = 16 // Timing pattern
Module.FORMAT    = 32 // Format info
Module.VERSION   = 64 // Version info
Module.MODIFIER  = 128 // Modified center module
```

## Preset API

### paramsSchema
```javascript
export const paramsSchema = {
  ParamName: {
    type: "boolean"|"number"|"color"|"select"|"file"|"array",
    default: any,
    // number: min, max, step
    // select: options: [...]
    // file: accept: ".png,.jpg"
    // array: props, resizable, defaultLength
  }
};
```

### renderSVG(qr, params) → string
Returns SVG markup string.

### renderCanvas(qr, params, canvas) → void
Draws on OffscreenCanvas.

## Available Presets
- **Basic** - Square/circle modules, logo, frame
- **Circle** - Circular modules, custom finder/alignment
- **Blocks** - Block style
- **Bubbles** - Rounded bubbles
- **Camo** - Camouflage
- **Dots** - Dotted pattern
- **Drawing** - Canvas-based
- **Glass** - Glassmorphism
- **Halftone** - Halftone dots
- **Layers** - Layered
- **Minimal** - Minimal
- **Mondrian** - Geometric
- **Neon** - Glow effect
- **Quantum** - Glitch
- **Tile** - Tiled
- **Alien** - Tech style
- **Tutorial** - Simple example

## Encoders
| Name | Use Case |
|------|----------|
| Byte | General UTF-8 (default) |
| Alphanumeric | A-Z, 0-9, space, $%*+-./: |
| Numeric | 0-9 only |
| Multi-segment | Auto-optimized |

## Error Correction
| Level | Code | Recovery |
|-------|------|----------|
| L | 0 | 7% |
| M | 1 | 15% |
| Q | 2 | 25% |
| H | 3 | 30% |

## Commands
```bash
pnpm install    # Install
pnpm run dev    # Dev server
pnpm run build  # Build
pnpm run start  # Preview build
pnpm run fmt    # Format
```

## Key Files
| Path | Purpose |
|------|---------|
| `presets/*.js` | Design presets |
| `src/lib/QrContext.tsx` | QR generation |
| `src/lib/RenderContext.tsx` | Rendering |
| `src/lib/params.ts` | Parameter system |
| `public/previewWorker.js` | Worker rendering |
| `public/utils.js` | Module flags, RNG |

## Module Access Pattern
```javascript
for (let y = 0; y < rowLen; y++) {
  for (let x = 0; x < rowLen; x++) {
    const module = qr.matrix[y * rowLen + x];
    if (module & Module.ON) {
      // Draw module at (x, y)
    }
  }
}
```

## Finder Pattern Positions
```javascript
// Top-left, Top-right, Bottom-left
const finders = [
  [0, 0],
  [rowLen - 7, 0],
  [0, rowLen - 7]
];
```

## Logo Area Calculation
```javascript
const logoInner = Math.floor(((1 - logoRatio) * size) / 2 - margin);
const logoUpper = rowLen - logoInner;
// Skip modules where x,y in [logoInner, logoUpper)
```