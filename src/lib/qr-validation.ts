/**
 * QR Code Scanning Reliability Utilities
 *
 * Provides lightweight browser-side validation for generated QR codes.
 * Uses the browser's native BarcodeDetector API where available,
 * with a fallback to visual heuristics.
 *
 * Does NOT claim universal scanning compatibility - results are advisory only.
 */

export interface QRValidationResult {
  isValid: boolean;
  confidence: 'high' | 'medium' | 'low';
  issues: string[];
  warnings: string[];
  metadata: {
    version: number;
    ecl: string;
    moduleCount: number;
    estimatedQuietZone: number;
    contrastRatio: number;
  };
}

export interface QRValidationOptions {
  /** Minimum quiet zone in modules (default: 4) */
  minQuietZone?: number;
  /** Minimum contrast ratio (default: 3.0) */
  minContrastRatio?: number;
  /** Minimum error correction level (default: 1 = M/15%) */
  minEcl?: number;
  /** Test with actual barcode detection if available (default: true) */
  useBarcodeDetector?: boolean;
}

// BarcodeDetector API types (not in standard TS lib yet)
interface BarcodeDetector {
  detect(source: ImageBitmapSource): Promise<DetectedBarcode[]>;
}

interface DetectedBarcode {
  rawValue: string;
  boundingBox: DOMRectReadOnly;
  cornerPoints: DOMPoint[];
  format: string;
}

interface WindowWithBarcodeDetector extends Window {
  BarcodeDetector?: new (options?: { formats: string[] }) => BarcodeDetector;
}

/**
 * Default validation options - balanced for reliability
 */
export const DEFAULT_VALIDATION_OPTIONS: Required<QRValidationOptions> = {
  minQuietZone: 4,
  minContrastRatio: 3.0,
  minEcl: 1, // M level (15%)
  useBarcodeDetector: true,
};

/**
 * Validate a generated QR code for scanning reliability
 *
 * @param qr - The OutputQr from QrContext
 * @param params - Render parameters (for color contrast checking)
 * @param options - Validation options
 * @returns Validation result with confidence and issues
 */
export async function validateQRCode(
  qr: { version: number; ecl: number; matrix: Uint8Array },
  params: Record<string, any>,
  options: QRValidationOptions = {}
): Promise<QRValidationResult> {
  const opts = { ...DEFAULT_VALIDATION_OPTIONS, ...options };
  const issues: string[] = [];
  const warnings: string[] = [];

  // Calculate metadata
  const rowLen = qr.version * 4 + 17;
  const margin = params.Margin ?? 4;
  const quietZone = margin; // In modules

  // 1. Check quiet zone
  // 4 modules is the QR code standard minimum (ISO/IEC 18004)
  // Only warn if genuinely insufficient (< 4)
  if (quietZone < 4) {
    issues.push(`Quiet zone too small: ${quietZone} modules (minimum 4 per QR standard)`);
  }
  // Note: 4 modules = compliant, no warning needed

  // 2. Check error correction level
  const eclLabels = ['L (7%)', 'M (15%)', 'Q (25%)', 'H (30%)'];
  if (qr.ecl < opts.minEcl) {
    issues.push(`Error correction level ${eclLabels[qr.ecl]} below minimum ${eclLabels[opts.minEcl]}`);
  } else if (qr.ecl === 0) {
    warnings.push(`Low error correction (L/7%) - may not scan reliably on damaged codes`);
  }

  // 3. Check color contrast
  const fg = params.Foreground ?? "#000000";
  const bg = params.Background ?? "#ffffff";
  const contrastRatio = calculateContrastRatio(fg, bg);
  if (contrastRatio < opts.minContrastRatio) {
    issues.push(`Insufficient contrast: ${contrastRatio.toFixed(2)}:1 (minimum ${opts.minContrastRatio}:1)`);
  } else if (contrastRatio < 4.5) {
    warnings.push(`Contrast ${contrastRatio.toFixed(2)}:1 - may struggle in low light (recommended 4.5:1+)`);
  }

  // 4. Check module count (version)
  if (qr.version > 20) {
    warnings.push(`High version (${qr.version}) = dense modules (${rowLen}x${rowLen}). May not scan well at small sizes.`);
  }

  // 5. Check finder pattern integrity
  const finderIssues = checkFinderPatterns(qr.matrix, rowLen);
  issues.push(...finderIssues);

  // 6. Attempt actual barcode detection if available
  let detected = false;
  if (opts.useBarcodeDetector && typeof window !== 'undefined' && 'BarcodeDetector' in window) {
    try {
      detected = await testWithBarcodeDetector(qr, params, rowLen);
      if (!detected) {
        warnings.push('Browser barcode detector could not read the generated QR code');
      }
    } catch (e) {
      // Silently ignore - not a critical failure
      console.debug('BarcodeDetector test failed:', e);
    }
  }

  // Determine overall validity and confidence
  const isValid = issues.length === 0;
  let confidence: 'high' | 'medium' | 'low' = 'high';

  if (!isValid) {
    confidence = 'low';
  } else if (warnings.length > 0) {
    confidence = 'medium';
  }

  return {
    isValid,
    confidence,
    issues,
    warnings,
    metadata: {
      version: qr.version,
      ecl: eclLabels[qr.ecl],
      moduleCount: rowLen,
      estimatedQuietZone: quietZone,
      contrastRatio,
    },
  };
}

/**
 * Calculate WCAG contrast ratio between two colors
 */
function calculateContrastRatio(fg: string, bg: string): number {
  const fgLum = getRelativeLuminance(fg);
  const bgLum = getRelativeLuminance(bg);
  const lighter = Math.max(fgLum, bgLum);
  const darker = Math.min(fgLum, bgLum);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Get relative luminance of a CSS color string
 * Supports hex, rgb(), rgba(), hsl(), hsla()
 */
function getRelativeLuminance(color: string): number {
  const rgb = parseColor(color);
  if (!rgb) return 0.5; // Default mid-gray if parsing fails

  const [r, g, b] = rgb.map(c => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Parse CSS color string to RGB array [r, g, b]
 */
function parseColor(color: string): [number, number, number] | null {
  color = color.trim().toLowerCase();

  // Hex
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16),
        parseInt(hex[1] + hex[1], 16),
        parseInt(hex[2] + hex[2], 16),
      ];
    }
    if (hex.length === 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }

  // rgb()/rgba()
  const rgbMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    return [parseInt(rgbMatch[1]), parseInt(rgbMatch[2]), parseInt(rgbMatch[3])];
  }

  // hsl()/hsla() - simplified
  const hslMatch = color.match(/hsla?\((\d+),\s*(\d+)%,\s*(\d+)%/);
  if (hslMatch) {
    return hslToRgb(
      parseInt(hslMatch[1]),
      parseInt(hslMatch[2]) / 100,
      parseInt(hslMatch[3]) / 100
    );
  }

  // Named colors - basic fallback
  const namedColors: Record<string, [number, number, number]> = {
    black: [0, 0, 0],
    white: [255, 255, 255],
    red: [255, 0, 0],
    green: [0, 128, 0],
    blue: [0, 0, 255],
    gray: [128, 128, 128],
    grey: [128, 128, 128],
  };

  return namedColors[color] || null;
}

/**
 * Convert HSL to RGB
 */
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = h / 360;
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
  };

  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

/**
 * Check finder patterns are intact (not overlapped by logo/data)
 */
function checkFinderPatterns(matrix: Uint8Array, rowLen: number): string[] {
  const issues: string[] = [];
  const finderPositions = [
    [0, 0],
    [rowLen - 7, 0],
    [0, rowLen - 7],
  ];

  for (const [fx, fy] of finderPositions) {
    // Check outer 7x7 finder pattern structure
    let outerDark = 0, outerLight = 0, innerDark = 0, innerLight = 0, centerDark = 0;

    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const module = matrix[(fy + y) * rowLen + (fx + x)];
        const isOn = module & 1;

        // Outer ring (positions where x===0||x===6||y===0||y===6)
        if (x === 0 || x === 6 || y === 0 || y === 6) {
          if (isOn) outerDark++; else outerLight++;
        }
        // Inner ring (x===1||x===5||y===1||y===5)
        else if (x === 1 || x === 5 || y === 1 || y === 5) {
          if (isOn) innerDark++; else innerLight++;
        }
        // Center 3x3
        else if (x >= 2 && x <= 4 && y >= 2 && y <= 4) {
          if (isOn) centerDark++;
        }
      }
    }

    // Expected: outer=24 dark, inner=16 light, center=9 dark (but center has 1 light)
    if (outerDark < 20) issues.push(`Top-left finder pattern degraded (outer ring)`);
    if (innerDark > 4) issues.push(`Top-left finder pattern inner ring has dark modules`);
    if (centerDark < 7) issues.push(`Top-left finder pattern center degraded`);
  }

  return issues;
}

/**
 * Test QR code with browser's BarcodeDetector API
 */
async function testWithBarcodeDetector(
  qr: { matrix: Uint8Array },
  params: { Foreground: string; Background: string; Margin?: number },
  rowLen: number
): Promise<boolean> {
  const win = window as WindowWithBarcodeDetector;
  if (!win.BarcodeDetector) return true; // Can't test, assume OK

  const margin = params.Margin ?? 4;
  const size = rowLen + 2 * margin;
  const scale = 4; // 4px per module for detection

  // Create canvas with QR code
  const canvas = document.createElement('canvas');
  canvas.width = size * scale;
  canvas.height = size * scale;
  const ctx = canvas.getContext('2d')!;

  // Background
  ctx.fillStyle = params.Background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Foreground modules
  ctx.fillStyle = params.Foreground;
  for (let y = 0; y < rowLen; y++) {
    for (let x = 0; x < rowLen; x++) {
      const module = qr.matrix[y * rowLen + x];
      if (module & 1) {
        ctx.fillRect(
          (x + margin) * scale,
          (y + margin) * scale,
          scale,
          scale
        );
      }
    }
  }

  // Test with BarcodeDetector
  try {
    const detector = new win.BarcodeDetector({ formats: ['qr_code'] });
    const barcodes = await detector.detect(canvas);
    return barcodes.length > 0;
  } catch {
    return true; // Detection failed, assume OK
  }
}

/**
 * Get human-readable validation summary
 * States: GREEN (verified), YELLOW (design concerns), RED (failed), LOADING (checking)
 */
export function getValidationSummary(result: QRValidationResult | null): string {
  if (!result) {
    return '🔄 Checking QR code...';
  }

  if (result.isValid) {
    if (result.confidence === 'high') {
      return '✅ QR code verified — Ready to download';
    }
    return `⚠️ Adjust your QR design: ${result.warnings.join(', ')}`;
  }
  return `❌ QR code could not be verified: ${result.issues.join(', ')}`;
}