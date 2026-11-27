# QR Code Generator Documentation

## Project Overview

**qrframe** is a code-based QR code generator built with SolidJS and Solid Start. It's inspired by [QRBTF](https://qrbtf.com) and [Anthony Fu's QR Toolkit](https://qrcode.antfu.me).

The project allows creating customizable QR codes through a web interface with a code editor. Users can:
- Customize QR code data (encoder, version, error correction, mask pattern)
- Customize appearance using presets or creating new ones via code
- Define arbitrary UI parameters in code

## Technology Stack

- **Framework**: SolidJS with Solid Start
- **QR Code Library**: `furious-qr` (version 3.0.0)
- **Styling**: UnoCSS
- **Editor**: CodeMirror 6
- **Build Tool**: Vite 8
- **Language**: TypeScript

## Project Structure

```
qrframe/
├── public/
│   ├── utils.js              # Shared utilities (Module constants, seeded random)
│   ├── previewWorker.js      # Web worker for rendering QR codes
│   ├── thumbnailWorker.js    # Web worker for thumbnail generation
│   └── favicon.svg
├── presets/                  # QR code design presets (15 presets)
│   ├── Basic.js              # Basic square/circle design with logo support
│   ├── Circle.js             # Circular modules with frame options
│   ├── Blocks.js             # Block-style design
│   ├── Bubbles.js            # Bubble/rounded design
│   ├── Camo.js               # Camouflage pattern
│   ├── Dots.js               # Dotted pattern
│   ├── Drawing.js            # Canvas-based drawing
│   ├── Glass.js              # Glassmorphism effect
│   ├── Halftone.js           # Halftone pattern
│   ├── Layers.js             # Layered design
│   ├── Minimal.js            # Minimal design
│   ├── Mondrian.js           # Mondrian-style geometric
│   ├── Neon.js               # Neon glow effect
│   ├── Quantum.js            # Quantum/glitch effect
│   ├── Tile.js               # Tiled pattern
│   ├── Alien.js              # Alien/tech style
│   └── Tutorial.js           # Simple tutorial example
├── src/
│   ├── app.tsx               # Main app component
│   ├── routes/index.tsx      # Main route
│   ├── components/
│   │   ├── editor/           # Editor components (CodeEditor, ParamsEditor, QrEditor, Settings)
│   │   ├── preview/          # QrPreview component
│   │   └── UI components     # Button, Select, ColorInput, etc.
│   ├── lib/
│   │   ├── QrContext.tsx     # QR generation context (furious-qr integration)
│   │   ├── RenderContext.tsx # Rendering context (SVG/Canvas)
│   │   ├── params.ts         # Parameter schema parsing
│   │   ├── presets.ts        # Preset registry
│   │   ├── options.ts        # ECL and Encoder constants
│   │   └── util.ts           # Utilities
│   ├── entry-client.tsx      # Client entry point
│   └── entry-server.tsx      # Server entry point
├── examples/                 # Example QR code outputs
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

## QR Code Generation Flow

### 1. Input Configuration (QrContext)

The QR code generation is configured through `InputQr`:

```typescript
type InputQr = {
  text: string;           // Data to encode
  minVersion: number;     // Minimum QR version (1-40)
  exactVersion: boolean;  // Use exact version
  minEcl: Ecl;            // Minimum error correction level (0-3)
  exactEcl: boolean;      // Use exact ECL
  encoder: EncoderName;   // "Byte" | "Alphanumeric" | "Numeric" | "Multi-segment"
  mask: Mask;             // Mask pattern (0-7, or -1 for auto)
};
```

### 2. QR Code Output (OutputQr)

After generation, the QR code contains:

```typescript
type OutputQr = Readonly<{
  text: string;
  version: number;        // Actual version used (1-40)
  ecl: Ecl;               // Error correction level used (0-3)
  mask: Mask;             // Mask pattern used (0-7)
  matrix: Uint8Array;     // Module matrix
}>;
```

### 3. Module Matrix

The `matrix` is a `Uint8Array` of size `(version * 4 + 17)²` representing the QR code modules.

**Module Flags (from `public/utils.js`):**

```javascript
const Module = {
  ON: 1 << 0,        // Module is on (dark)
  DATA: 1 << 1,      // Data module
  FINDER: 1 << 2,    // Finder pattern
  ALIGNMENT: 1 << 3, // Alignment pattern
  TIMING: 1 << 4,    // Timing pattern
  FORMAT: 1 << 5,    // Format information
  VERSION: 1 << 6,   // Version information
  MODIFIER: 1 << 7,  // Modified module (center of finder/alignment, format/version copies)
};
```

**Matrix Layout:**
- Row length: `version * 4 + 17`
- Modules stored left-to-right, top-to-bottom
- Access: `matrix[y * rowLen + x]`

### 4. Rendering (RenderContext)

Two rendering modes supported:

```typescript
type RenderSVG = (qr: OutputQr, params: Params) => string;
type RenderCanvas = (qr: OutputQr, params: Params, ctx: CanvasRenderingContext2D) => void;
```

Rendering happens in a Web Worker (`public/previewWorker.js`) with a 5-second timeout.

## Preset System

### Preset Structure

Each preset exports:
1. `paramsSchema` - Defines UI controls and their types
2. `renderSVG` or `renderCanvas` - Rendering function

### Parameter Schema Types

```typescript
type ParamsSchema = {
  [label: string]: {
    type: "boolean" | "number" | "color" | "select" | "file" | "array";
    default?: any;
    // Additional type-specific properties:
    // number: min, max, step
    // select: options: any[]
    // file: accept: string
    // array: props, resizable, defaultLength
  };
};
```

### Available Parameter Types

| Type | Component | Default | Extra Props |
|------|-----------|---------|-------------|
| `boolean` | Switch | `false` | - |
| `number` | NumberInput | `0` | `min`, `max`, `step` |
| `color` | ColorInput | `#000000` | - |
| `select` | Select | First option | `options: any[]` |
| `file` | FileInput | `null` | `accept: string` |
| `array` | (Custom) | `[]` | `props`, `resizable`, `defaultLength` |

### Preset Registration

Presets are registered in `src/lib/presets.ts`:

```typescript
export const PRESET_CODE = {
  Basic,
  Circle,
  Camo,
  Neon,
  Glass,
  Mondrian,
  Quantum,
  Tile,
  Drawing,
  Halftone,
  Layers,
  Dots,
  Minimal,
  Blocks,
  Bubbles,
  Alien,
};
```

## Encoder Options

| Encoder | Description |
|---------|-------------|
| `Byte` | UTF-8 byte encoding (default) |
| `Alphanumeric` | Alphanumeric only (0-9, A-Z, space, $%*+-./:) |
| `Numeric` | Numeric only (0-9) |
| `Multi-segment` | Automatic segment optimization |

## Error Correction Levels

| Level | Code | Recovery |
|-------|------|----------|
| L | 0 | ~7% |
| M | 1 | ~15% |
| Q | 2 | ~25% |
| H | 3 | ~30% |

## Mask Patterns

8 mask patterns (0-7) plus auto (-1). The mask affects module placement to avoid problematic patterns.

## Example: Creating a Custom Preset

```javascript
// MyPreset.js
import { Module } from "qrframe";

export const paramsSchema = {
  Margin: {
    type: "number",
    min: 0,
    max: 20,
    step: 0.5,
    default: 4,
  },
  Foreground: {
    type: "color",
    default: "#1a1a2e",
  },
  Background: {
    type: "color",
    default: "#f5f5f5",
  },
  ModuleSize: {
    type: "number",
    min: 0.5,
    max: 2,
    step: 0.1,
    default: 1,
  },
  CornerRadius: {
    type: "number",
    min: 0,
    max: 1,
    step: 0.05,
    default: 0.3,
  },
};

export async function renderSVG(qr, params) {
  const rowLen = qr.version * 4 + 17;
  const margin = params.Margin;
  const fg = params.Foreground;
  const bg = params.Background;
  const moduleSize = params.ModuleSize;
  const radius = params.CornerRadius * moduleSize / 2;
  const offset = (1 - moduleSize) / 2;

  const size = rowLen + 2 * margin;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-margin} ${-margin} ${size} ${size}">`;
  svg += `<rect x="${-margin}" y="${-margin}" width="${size}" height="${size}" fill="${bg}"/>`;
  svg += `<path fill="${fg}" d="`;

  for (let y = 0; y < rowLen; y++) {
    for (let x = 0; x < rowLen; x++) {
      const module = qr.matrix[y * rowLen + x];
      if (!(module & Module.ON)) continue;
      if (module & Module.FINDER) continue;

      const xPos = x + offset;
      const yPos = y + offset;
      
      if (radius > 0) {
        svg += `M${xPos + radius},${yPos}h${moduleSize - 2 * radius}a${radius},${radius} 0,0,1 ${radius},${radius}v${moduleSize - 2 * radius}a${radius},${radius} 0,0,1 -${radius},${radius}h-${moduleSize - 2 * radius}a${radius},${radius} 0,0,1 -${radius},-${radius}v-${moduleSize - 2 * radius}a${radius},${radius} 0,0,1 ${radius},-${radius}z`;
      } else {
        svg += `M${xPos},${yPos}h${moduleSize}v${moduleSize}h-${moduleSize}z`;
      }
    }
  }

  // Draw finder patterns separately
  for (const [fx, fy] of [[0, 0], [rowLen - 7, 0], [0, rowLen - 7]]) {
    // Outer
    svg += `M${fx},${fy}h7v7h-7z`;
    // Inner
    svg += `M${fx + 1},${fy + 1}h5v5h-5z`;
    // Center
    svg += `M${fx + 2},${fy + 2}h3v3h-3z`;
  }

  svg += `"/></svg>`;
  return svg;
}
```

## Running the Project

```bash
# Install dependencies
pnpm install

# Development server
pnpm run dev

# Build for production
pnpm run build

# Preview production build
pnpm run start

# Format code
pnpm run fmt
```

## Self-Hosting

After building:
```bash
pnpm run build
```
Static files are in `.output/public`. Serve with any static file server.

## API Reference

### QR Generation (furious-qr)

The project uses `furious-qr` for QR generation. Key functions:

```typescript
import { 
  ByteEncoder, 
  AlphanumericEncoder, 
  NumericEncoder, 
  MixedEncoder,
  Mask,
  generateWithEncoder,
  type Ecl 
} from "furious-qr";

const qr = generateWithEncoder(data, {
  encoder: ByteEncoder,
  minVersion: 1,
  maxVersion: 40,
  ecl: 1, // M level
  mask: 2, // or -1 for auto
});
```

### Utility Functions

From `public/utils.js`:
- `Module` - Module flag constants
- `getSeededRand(seed)` - Seeded random number generator (splitmix32)

## Example Presets Explained

### Basic (`presets/Basic.js`)
- Square or diamond/squircle modules
- Configurable margin, colors, roundness
- Optional corner frame
- Logo support with size and visibility options

### Circle (`presets/Circle.js`)
- Circular modules
- Frame thickness option
- Customizable finder/alignment patterns (circle/square/default)
- Logo support

### Tutorial (`presets/Tutorial.js`)
- Minimal example showing basic structure
- Simple square modules
- Only margin and colors as parameters

## Web Workers

### Preview Worker (`public/previewWorker.js`)
Handles SVG/Canvas rendering in background:
- Imports preset module dynamically
- Calls `renderSVG` or `renderCanvas`
- Returns result or error via `postMessage`
- 5-second timeout enforced

### Thumbnail Worker (`public/thumbnailWorker.js`)
Generates small preview thumbnails for preset selector.

## Key Files for Customization

| File | Purpose |
|------|---------|
| `presets/*.js` | Design presets |
| `src/lib/presets.ts` | Preset registry |
| `src/lib/QrContext.tsx` | QR generation settings |
| `src/lib/RenderContext.tsx` | Rendering pipeline |
| `src/lib/params.ts` | Parameter schema system |
| `src/components/editor/QrEditor.tsx` | Main editor UI |
| `public/previewWorker.js` | Rendering worker |

## License

MIT License - see LICENSE file for details.

---

*This documentation was generated for the qrframe project to enable AI assistants like ChatGPT to understand the codebase structure, QR generation flow, preset system, and customization options.*