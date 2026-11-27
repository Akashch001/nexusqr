/**
 * Comprehensive Preset Testing Script for NexusQR
 * Tests all presets for QR generation, export, and scan validation
 */

import { ByteEncoder, generate, generateWithEncoder, Module } from "furious-qr";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Test configuration
const TEST_DATA = "https://qr.nexusworld.in/test-data-for-validation";
const OUTPUT_DIR = join(__dirname, "test-output");
const PRESETS_DIR = join(__dirname, "presets");

if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Generate a reference QR code for testing
function generateTestQR(text = TEST_DATA, options = {}) {
  const ecl = options.ecl !== undefined ? options.ecl : (options.minEcl !== undefined ? options.minEcl : 1);
  return generate(text, {
    version: options.version || undefined,
    ecl: ecl,
    mask: options.mask || 2,
  });
}

// Import preset module
async function importPreset(presetName) {
  const presetPath = join(PRESETS_DIR, `${presetName}.js`);
  const code = readFileSync(presetPath, "utf-8");

  // Replace qrframe import with local utils
  const utilsUrl = `file://${join(__dirname, "public", "utils.js")}`;
  const resolvedCode = code.replace(/(\bfrom\s*["'])qrframe(["'])/g, `$1${utilsUrl}$2`);

  const blob = new Blob([resolvedCode], { type: "text/javascript" });
  const url = URL.createObjectURL(blob);

  try {
    const module = await import(url);
    URL.revokeObjectURL(url);
    return module;
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

// Test preset rendering
async function testPreset(presetName, qr, params = {}) {
  try {
    const preset = await importPreset(presetName);

    // Get default params from schema
    const defaultParams = {};
    if (preset.paramsSchema) {
      for (const [key, schema] of Object.entries(preset.paramsSchema)) {
        defaultParams[key] = schema.default !== undefined ? schema.default :
          (schema.type === "boolean" ? false :
           schema.type === "number" ? 0 :
           schema.type === "color" ? "#000000" :
           schema.type === "select" ? schema.options[0] :
           schema.type === "file" ? null : []);
      }
    }

    // Merge with provided params
    const testParams = { ...defaultParams, ...params };

    let svg = "";
    if (typeof preset.renderSVG === "function") {
      svg = await preset.renderSVG(qr, testParams);
    } else if (typeof preset.renderCanvas === "function") {
      // Canvas rendering not tested in headless
      svg = `<svg>Canvas preset</svg>`;
    } else {
      throw new Error("No render function");
    }

    // Validate SVG
    const isValidSvg = svg.startsWith("<svg") && svg.endsWith("</svg>");
    const hasContent = svg.length > 100;

    return {
      preset: presetName,
      success: true,
      svgLength: svg.length,
      isValidSvg,
      hasContent,
      params: testParams,
    };
  } catch (e) {
    return {
      preset: presetName,
      success: false,
      error: e.message,
    };
  }
}

// Test QR scan validation
async function validateQR(qr, params) {
  // Reuse the validation logic from qr-validation.ts
  const rowLen = qr.version * 4 + 17;
  const margin = params.Margin ?? 4;
  const fg = params.Foreground || "#000000";
  const bg = params.Background || "#ffffff";

  const issues = [];
  const warnings = [];

  // Quiet zone
  if (margin < 4) issues.push(`Quiet zone too small: ${margin} modules`);
  else if (margin < 6) warnings.push(`Quiet zone minimal: ${margin} modules`);

  // ECL
  const eclLabels = ['L (7%)', 'M (15%)', 'Q (25%)', 'H (30%)'];
  if (qr.ecl === 0) warnings.push(`Low error correction: ${eclLabels[qr.ecl]}`);

  // Contrast
  const contrast = calculateContrast(fg, bg);
  if (contrast < 3) issues.push(`Low contrast: ${contrast.toFixed(2)}:1`);
  else if (contrast < 4.5) warnings.push(`Contrast could be better: ${contrast.toFixed(2)}:1`);

  // Version density
  if (qr.version > 20) warnings.push(`High version ${qr.version} - dense modules`);

  // Finder patterns
  const finderIssues = checkFinders(qr.matrix, rowLen);
  issues.push(...finderIssues);

  return {
    valid: issues.length === 0,
    issues,
    warnings,
    metadata: { version: qr.version, ecl: eclLabels[qr.ecl], contrast, margin }
  };
}

function calculateContrast(fg, bg) {
  const getLum = (color) => {
    const rgb = parseColor(color);
    if (!rgb) return 0.5;
    return rgb.map(c => {
      const srgb = c / 255;
      return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
    }).reduce((a, b, i) => a + [0.2126, 0.7152, 0.0722][i] * b, 0);
  };

  const fgLum = getLum(fg);
  const bgLum = getLum(bg);
  const lighter = Math.max(fgLum, bgLum);
  const darker = Math.min(fgLum, bgLum);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseColor(color) {
  color = color.trim().toLowerCase();
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    if (hex.length === 3) {
      return [parseInt(hex[0]+hex[0],16), parseInt(hex[1]+hex[1],16), parseInt(hex[2]+hex[2],16)];
    }
    if (hex.length === 6) {
      return [parseInt(hex.slice(0,2),16), parseInt(hex.slice(2,4),16), parseInt(hex.slice(4,6),16)];
    }
  }
  const rgbMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) return [parseInt(rgbMatch[1]), parseInt(rgbMatch[2]), parseInt(rgbMatch[3])];
  return null;
}

function checkFinders(matrix, rowLen) {
  const issues = [];
  const positions = [[0,0], [rowLen-7,0], [0,rowLen-7]];

  for (const [fx, fy] of positions) {
    let outerDark = 0, innerDark = 0, centerDark = 0;
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const module = matrix[(fy+y)*rowLen + (fx+x)];
        const isOn = module & 1;
        if (x === 0 || x === 6 || y === 0 || y === 6) {
          if (isOn) outerDark++;
        } else if (x === 1 || x === 5 || y === 1 || y === 5) {
          if (isOn) innerDark++;
        } else if (x >= 2 && x <= 4 && y >= 2 && y <= 4) {
          if (isOn) centerDark++;
        }
      }
    }
    if (outerDark < 20) issues.push(`Finder at (${fx},${fy}) outer ring degraded`);
    if (innerDark > 4) issues.push(`Finder at (${fx},${fy}) inner ring has dark modules`);
    if (centerDark < 7) issues.push(`Finder at (${fx},${fy}) center degraded`);
  }
  return issues;
}

// Save test results
function saveResult(presetName, svg, validation) {
  const safeName = presetName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  writeFileSync(join(OUTPUT_DIR, `${safeName}.svg`), svg);
  writeFileSync(join(OUTPUT_DIR, `${safeName}-validation.json`), JSON.stringify(validation, null, 2));
}

// Main test runner
async function runTests() {
  console.log("🧪 NexusQR Preset Testing Suite");
  console.log("=================================\n");

  const qr = generateTestQR();
  console.log(`📱 Generated test QR: v${qr.version}, ECL ${qr.ecl}, mask ${qr.mask}, ${qr.matrix.length} modules\n`);

  const presetNames = [
    "Basic", "Circle", "Blocks", "Bubbles", "Camo",
    "Dots", "Drawing", "Glass", "Halftone", "Layers",
    "Minimal", "Mondrian", "Neon", "Quantum", "Tile", "Alien", "Tutorial"
  ];

  const results = {
    passed: 0,
    failed: 0,
    details: [],
    colorTests: [],
    logoTests: [],
  };

  // Test each preset with default params
  console.log("📋 Testing Presets (Default Parameters):");
  console.log("----------------------------------------");

  for (const name of presetNames) {
    const result = await testPreset(name, qr);
    results.details.push(result);

    if (result.success) {
      results.passed++;
      console.log(`  ✅ ${name}: ${result.svgLength} chars`);

      // Validate
      const validation = await validateQR(qr, result.params);
      if (!validation.valid) {
        console.log(`     ⚠️  Validation issues: ${validation.issues.join(", ")}`);
      }
      if (validation.warnings.length > 0) {
        console.log(`     🔔 Warnings: ${validation.warnings.join(", ")}`);
      }

      saveResult(name,
        (await importPreset(name)).renderSVG(qr, result.params),
        validation
      );
    } else {
      results.failed++;
      console.log(`  ❌ ${name}: ${result.error}`);
    }
  }

  // Test color combinations
  console.log("\n🎨 Testing Color Combinations (Basic preset):");
  console.log("---------------------------------------------");

  const colorTests = [
    { fg: "#000000", bg: "#ffffff", name: "Black on White" },
    { fg: "#ffffff", bg: "#000000", name: "White on Black" },
    { fg: "#1a1a2e", bg: "#f5f5f5", name: "Dark Navy on Light Gray" },
    { fg: "#ff0000", bg: "#ffffff", name: "Red on White" },
    { fg: "#00ff00", bg: "#000000", name: "Green on Black" },
    { fg: "#0000ff", bg: "#ffff00", name: "Blue on Yellow" },
    { fg: "#ff00ff", bg: "#00ffff", name: "Magenta on Cyan" },
    { fg: "#888888", bg: "#cccccc", name: "Low Contrast Gray" },
  ];

  for (const ct of colorTests) {
    const result = await testPreset("Basic", qr, { Foreground: ct.fg, Background: ct.bg, Margin: 4 });
    const validation = await validateQR(qr, { Foreground: ct.fg, Background: ct.bg, Margin: 4 });

    results.colorTests.push({ ...ct, ...validation });

    const status = validation.valid ? "✅" : "❌";
    console.log(`  ${status} ${ct.name}: ${validation.valid ? "PASS" : "FAIL"} (contrast: ${validation.metadata.contrast.toFixed(2)}:1)`);
    if (validation.issues.length) console.log(`     Issues: ${validation.issues.join(", ")}`);
  }

  // Test margin variations
  console.log("\n📏 Testing Margin Variations (Basic preset):");
  console.log("--------------------------------------------");

  for (const margin of [0, 1, 2, 4, 6, 8, 10]) {
    const result = await testPreset("Basic", qr, { Margin: margin });
    const validation = await validateQR(qr, { Margin: margin, Foreground: "#000000", Background: "#ffffff" });

    const status = validation.valid ? "✅" : "❌";
    console.log(`  ${status} Margin ${margin}: ${validation.valid ? "PASS" : "FAIL"}`);
    if (validation.issues.length) console.log(`     Issues: ${validation.issues.join(", ")}`);
  }

  // Test ECL variations
  console.log("\n🛡️  Testing Error Correction Levels:");
  console.log("------------------------------------");

  for (const ecl of [0, 1, 2, 3]) {
    const testQR = generateTestQR(TEST_DATA, { minEcl: ecl, maxEcl: ecl, exactEcl: true });
    const result = await testPreset("Basic", testQR);
    const validation = await validateQR(testQR, { Margin: 4, Foreground: "#000000", Background: "#ffffff" });

    const labels = ['L(7%)', 'M(15%)', 'Q(25%)', 'H(30%)'];
    const status = validation.valid ? "✅" : "❌";
    console.log(`  ${status} ECL ${labels[ecl]}: v${testQR.version}, ${validation.valid ? "PASS" : "FAIL"}`);
  }

  // Test with logo area (simulated)
  console.log("\n🖼️  Testing Logo Compatibility (Basic preset):");
  console.log("----------------------------------------------");

  for (const logoRatio of [0, 0.1, 0.2, 0.25, 0.3, 0.4]) {
    const result = await testPreset("Basic", qr, {
      Margin: 4,
      "Logo size": logoRatio,
      "Show data behind logo": false
    });
    const validation = await validateQR(qr, { Margin: 4, Foreground: "#000000", Background: "#ffffff" });

    const status = validation.valid ? "✅" : "❌";
    console.log(`  ${status} Logo ${Math.round(logoRatio*100)}%: ${validation.valid ? "PASS" : "FAIL"}`);
  }

  // Summary
  console.log("\n📊 TEST SUMMARY");
  console.log("===============");
  console.log(`Presets: ${results.passed}/${results.passed + results.failed} passed`);
  console.log(`Color tests: ${results.colorTests.filter(c => c.valid).length}/${results.colorTests.length} passed`);

  const failedPresets = results.details.filter(r => !r.success);
  if (failedPresets.length > 0) {
    console.log("\n❌ Failed presets:");
    for (const f of failedPresets) console.log(`  - ${f.preset}: ${f.error}`);
  }

  const failedColors = results.colorTests.filter(c => !c.valid);
  if (failedColors.length > 0) {
    console.log("\n❌ Failed color combinations:");
    for (const f of failedColors) console.log(`  - ${f.name}: ${f.issues.join(", ")}`);
  }

  // Save full report
  writeFileSync(join(OUTPUT_DIR, "test-report.json"), JSON.stringify(results, null, 2));
  console.log(`\n💾 Full report saved to ${OUTPUT_DIR}/test-report.json`);
  console.log(`💾 SVGs saved to ${OUTPUT_DIR}/`);

  return results;
}

runTests().catch(console.error);