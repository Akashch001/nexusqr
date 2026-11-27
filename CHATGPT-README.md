# QR Code Generator Project - Quick Summary for ChatGPT

## What is this?

**qrframe** - A web-based QR code generator where you design QR codes by writing JavaScript code. Think of it like a code playground for QR code designs.

## Key Concepts

| Concept | Description |
|---------|-------------|
| **Preset** | A JavaScript file that defines how a QR code looks (parameters + render function) |
| **paramsSchema** | Defines the UI controls (sliders, color pickers, dropdowns, file uploads) |
| **renderSVG(qr, params)** | Function that returns SVG string - this is where you draw the QR code |
| **qr.matrix** | Uint8Array containing the QR code modules (0 = light, 1 = dark + metadata flags) |

## Files You Should Know

```
presets/
  ├── Basic.js       # Start here - simple, well-commented
  ├── Circle.js      # Circular modules
  ├── Tutorial.js    # Minimal 40-line example
  └── ...13 more presets

src/lib/
  ├── QrContext.tsx     # QR generation (uses furious-qr library)
  ├── RenderContext.tsx # SVG/Canvas rendering pipeline
  └── params.ts         # Parameter schema system

public/
  ├── utils.js         # Module flags (ON, FINDER, DATA, etc.)
  └── previewWorker.js # Runs renderSVG in background thread
```

## The QR Matrix

```javascript
// Size calculation
const rowLen = version * 4 + 17;  // e.g., version 1 = 21x21

// Access module at (x, y)
const module = qr.matrix[y * rowLen + x];

// Check flags (bitwise)
if (module & Module.ON)     // Is this a dark module?
if (module & Module.FINDER) // Is this part of a finder pattern?
if (module & Module.DATA)   // Is this a data module?
```

## Creating a New Preset

1. Copy `PRESET-TEMPLATE.js` → `presets/MyDesign.js`
2. Edit `paramsSchema` to add your UI controls
3. Edit `renderSVG(qr, params)` to draw your design
4. Add to `src/lib/presets.ts`
5. Run `pnpm run dev`

## Run Locally

```bash
pnpm install
pnpm run dev    # Opens at http://localhost:3000
```

## The Mental Model

```
User Input (text, settings)
        │
        ▼
furious-qr library → generates qr.matrix (Uint8Array)
        │
        ▼
Your renderSVG(qr, params) function
        │
        ├── Loops through qr.matrix
        ├── Checks Module flags
        ├── Draws SVG paths for each "ON" module
        ├── Skips/handles FINDER patterns specially
        └── Returns SVG string
        │
        ▼
Browser displays SVG
```

## Common Patterns

**Draw a module:**
```javascript
svg += `M${x},${y}h1v1h-1z`;  // 1x1 square at (x,y)
```

**Skip finder patterns:**
```javascript
if (module & Module.FINDER) continue;
```

**Handle logo area:**
```javascript
if (x >= logoInner && y >= logoInner && x < logoUpper && y < logoUpper) continue;
```

**Format numbers for SVG:**
```javascript
const fmt = n => n.toFixed(2).replace(/\.00$/, "");
```

## Need Help?

- Read `QR-CODE-DOCUMENTATION.md` for full docs
- Read `QR-CODE-QUICK-REFERENCE.md` for cheatsheet
- Check `presets/Basic.js` and `presets/Tutorial.js` for examples
- The `public/utils.js` has the Module flag constants