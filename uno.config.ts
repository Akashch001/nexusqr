import transformerVariantGroup from "@unocss/transformer-variant-group";
import { defineConfig } from "unocss";

export default defineConfig({
  blocklist: [
    "resize",
    /^[a-z]{2}$/,
    /^[a-z]\d/,
  ],
  content: {
    filesystem: ["src/entry-server.tsx"],
  },
  transformers: [transformerVariantGroup()],
  theme: {
    colors: {
      // NexusQR Brand Colors
      brand: {
        primary: "#6366F1",      // Indigo
        primaryHover: "#4F46E5",
        primarySoft: "#EEF2FF",
        secondary: "#F43F5E",    // Rose
        secondaryHover: "#E11D48",
        secondarySoft: "#FFF1F2",
        accent: "#BEF264",       // Lime
        accentHover: "#A3E637",
        accentSoft: "#F7FEE7",
      },
      // Semantic Colors
      semantic: {
        success: "#10B981",
        successSoft: "#ECFDF5",
        warning: "#F59E0B",
        warningSoft: "#FFFBEB",
        error: "#EF4444",
        errorSoft: "#FEF2F2",
        info: "#06B6D4",
        infoSoft: "#ECFEFF",
      },
      // Neutral Scale (Light Mode)
      neutral: {
        0: "#FAFAF9",    // Canvas
        50: "#F5F5F4",
        100: "#E7E5E4",
        200: "#D6D3D1",
        300: "#A8A29E",
        400: "#78716C",
        500: "#57534E",
        600: "#44403C",
        700: "#292524",
        800: "#1C1917",
        900: "#0C0A09",   // Ink
        950: "#030202",
      },
      // Dark Mode Overrides (applied via .dark class)
      dark: {
        0: "#0C0A09",    // Ink
        50: "#1C1917",
        100: "#292524",
        200: "#44403C",
        300: "#57534E",
        400: "#78716C",
        500: "#A8A29E",
        600: "#D6D3D1",
        700: "#E7E5E4",
        800: "#F5F5F4",
        900: "#FAFAF9",   // Canvas
        950: "#FFFFFF",
      },
      // Surface Colors
      surface: {
        base: "#FFFFFF",
        elevated: "#FAFAF9",
        overlay: "#0C0A09/80",
      },
      // Foreground Colors
      fg: {
        primary: "#0C0A09",
        secondary: "#44403C",
        muted: "#78716C",
        inverse: "#FAFAF9",
        link: "#6366F1",
      },
      // Border Colors
      border: {
        light: "#E7E5E4",
        DEFAULT: "#D6D3D1",
        dark: "#A8A29E",
        focus: "#6366F1",
      },
    },
    fontFamily: {
      display: ["Space Grotesk", "system-ui", "sans-serif"],
      body: ["Inter", "system-ui", "sans-serif"],
      mono: ["JetBrains Mono", "ui-monospace", "monospace"],
    },
    fontSize: {
      // Display / Heading Scale
      "display-xl": ["4rem", { lineHeight: "1.1", letterSpacing: "-0.02em", fontWeight: "700" }], // 64px
      "display-lg": ["3rem", { lineHeight: "1.15", letterSpacing: "-0.02em", fontWeight: "700" }], // 48px
      "display-md": ["2.25rem", { lineHeight: "1.2", letterSpacing: "-0.01em", fontWeight: "600" }], // 36px
      "display-sm": ["1.875rem", { lineHeight: "1.25", letterSpacing: "-0.01em", fontWeight: "600" }], // 30px
      "h1": ["2.25rem", { lineHeight: "1.2", fontWeight: "600" }], // 36px
      "h2": ["1.875rem", { lineHeight: "1.25", fontWeight: "600" }], // 30px
      "h3": ["1.5rem", { lineHeight: "1.3", fontWeight: "600" }], // 24px
      "h4": ["1.25rem", { lineHeight: "1.35", fontWeight: "500" }], // 20px
      "h5": ["1.125rem", { lineHeight: "1.4", fontWeight: "500" }], // 18px
      "h6": ["1rem", { lineHeight: "1.4", fontWeight: "500" }], // 16px
      // Body Scale
      "body-xl": ["1.125rem", { lineHeight: "1.6", fontWeight: "400" }], // 18px
      "body-lg": ["1rem", { lineHeight: "1.6", fontWeight: "400" }], // 16px
      "body": ["0.9375rem", { lineHeight: "1.6", fontWeight: "400" }], // 15px
      "body-sm": ["0.875rem", { lineHeight: "1.5", fontWeight: "400" }], // 14px
      "caption": ["0.8125rem", { lineHeight: "1.5", fontWeight: "400" }], // 13px
      "caption-sm": ["0.75rem", { lineHeight: "1.4", fontWeight: "500" }], // 12px
      // Code
      "code": ["0.8125rem", { lineHeight: "1.6", fontFamily: "JetBrains Mono" }],
      "code-sm": ["0.75rem", { lineHeight: "1.6", fontFamily: "JetBrains Mono" }],
    },
    spacing: {
      // 4px base scale
      "0": "0",
      "1": "0.25rem",   // 4px
      "2": "0.5rem",    // 8px
      "3": "0.75rem",   // 12px
      "4": "1rem",      // 16px
      "5": "1.25rem",   // 20px
      "6": "1.5rem",    // 24px
      "7": "1.75rem",   // 28px
      "8": "2rem",      // 32px
      "9": "2.25rem",   // 36px
      "10": "2.5rem",   // 40px
      "11": "2.75rem",  // 44px
      "12": "3rem",     // 48px
      "14": "3.5rem",   // 56px
      "16": "4rem",     // 64px
      "20": "5rem",     // 80px
      "24": "6rem",     // 96px
      "28": "7rem",     // 112px
      "32": "8rem",     // 128px
    },
    borderRadius: {
      "none": "0",
      "xs": "0.125rem",   // 2px
      "sm": "0.25rem",    // 4px
      "DEFAULT": "0.375rem", // 6px
      "md": "0.5rem",     // 8px
      "lg": "0.75rem",    // 12px
      "xl": "1rem",       // 16px
      "2xl": "1.5rem",    // 24px
      "full": "9999px",
    },
    boxShadow: {
      "xs": "0 1px 2px 0 rgb(12 10 9 / 0.05)",
      "sm": "0 1px 3px 0 rgb(12 10 9 / 0.1), 0 1px 2px -1px rgb(12 10 9 / 0.1)",
      "DEFAULT": "0 4px 6px -1px rgb(12 10 9 / 0.1), 0 2px 4px -2px rgb(12 10 9 / 0.1)",
      "md": "0 10px 15px -3px rgb(12 10 9 / 0.1), 0 4px 6px -4px rgb(12 10 9 / 0.1)",
      "lg": "0 20px 25px -5px rgb(12 10 9 / 0.1), 0 8px 10px -6px rgb(12 10 9 / 0.1)",
      "xl": "0 25px 50px -12px rgb(12 10 9 / 0.15)",
      "2xl": "0 35px 60px -15px rgb(12 10 9 / 0.2)",
      "inner": "inset 0 2px 4px 0 rgb(12 10 9 / 0.05)",
      "focus": "0 0 0 3px #EEF2FF",
      "focus-dark": "0 0 0 3px #312E81",
    },
    animation: {
      keyframes: {
        "collapsible-exit": "{ from { height: var(--kb-collapsible-content-height); } to { height: 0; } }",
        "collapsible-enter": "{ from { height: 0; } to { height: var(--kb-collapsible-content-height); } }",
        "slide-in": "{ from { transform: translateX(calc(100% + 16px)); } to { transform: translateX(0); } }",
        "swipe-out": "{ from { transform: translateX(var(--kb-toast-swipe-end-x)); } to { transform: translateX(calc(100% + 16px)); } }",
        "fade-out": "{ from { opacity: 0.5; } to { opacity: 0; } }",
        "scale-in": "{ from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }",
        "slide-up": "{ from { transform: translateY(10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }",
        "slide-down": "{ from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }",
        "pulse-soft": "{ 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }",
        "spin": "{ from { transform: rotate(0deg); } to { transform: rotate(360deg); } }",
      },
      durations: {
        "fast": "100ms",
        "DEFAULT": "150ms",
        "normal": "200ms",
        "slow": "300ms",
        "collapsible": "300ms",
      },
      timingFns: {
        "DEFAULT": "cubic-bezier(0.4, 0, 0.2, 1)",
        "ease-out": "cubic-bezier(0, 0, 0.2, 1)",
        "ease-in": "cubic-bezier(0.4, 0, 1, 1)",
        "ease-in-out": "cubic-bezier(0.4, 0, 0.2, 1)",
        "spring": "cubic-bezier(0.34, 1.56, 0.64, 1)",
        "bounce": "cubic-bezier(0.68, -0.55, 0.265, 1.55)",
      },
    },
    transitionDuration: {
      "fast": "100ms",
      "DEFAULT": "150ms",
      "normal": "200ms",
      "slow": "300ms",
    },
    transitionTimingFunction: {
      "DEFAULT": "cubic-bezier(0.4, 0, 0.2, 1)",
      "spring": "cubic-bezier(0.34, 1.56, 0.64, 1)",
    },
    zIndex: {
      "0": "0",
      "10": "10",
      "20": "20",
      "30": "30",
      "40": "40",
      "50": "50",
      "dropdown": "100",
      "sticky": "200",
      "overlay": "300",
      "modal": "400",
      "popover": "500",
      "tooltip": "600",
      "toast": "700",
    },
  },
  preflights: [
    {
      getCSS: ({ theme }) => `
        * {
          --un-default-border-color: ${theme.colors.border.DEFAULT};
        }
        :root {
          color-scheme: light dark;
        }
      `,
    },
  ],
  shortcuts: {
    // Layout
    "container": "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8",
    "container-narrow": "max-w-3xl mx-auto px-4 sm:px-6 lg:px-8",
    "bento-grid": "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
    "bento-grid-2": "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",

    // Typography
    "text-display": "font-display text-display-md",
    "text-h1": "font-display text-h1",
    "text-h2": "font-display text-h2",
    "text-h3": "font-display text-h3",
    "text-h4": "font-display text-h4",
    "text-body": "font-body text-body",
    "text-body-lg": "font-body text-body-lg",
    "text-body-sm": "font-body text-body-sm",
    "text-caption": "font-body text-caption",
    "text-mono": "font-mono text-code",
    "text-mono-sm": "font-mono text-code-sm",

    // Surfaces
    "surface": "bg-white dark:bg-neutral-900",
    "surface-elevated": "bg-neutral-50 dark:bg-neutral-800",
    "surface-overlay": "bg-neutral-950/80 dark:bg-neutral-0/80",

    // Borders
    "border-default": "border border-border",
    "border-focus": "border-2 border-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2",

    // Shadows
    "shadow-card": "shadow-sm hover:shadow-md transition-shadow duration-200",
    "shadow-elevated": "shadow-lg",

    // Interactive
    "interactive": "transition-colors duration-fast hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2",
    "interactive-scale": "interactive active:scale-[0.98] transition-transform duration-fast",
  },
});
