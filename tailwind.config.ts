import type { Config } from "tailwindcss";

/**
 * Every colour resolves through a CSS variable so a client store can rebrand
 * from configuration alone. The fallbacks match src/app/globals.css, which is
 * the canonical definition — see the token rationale there.
 */
/**
 * Lets opacity modifiers (`bg-brand-ink/40`) work on variable-backed colours:
 * Tailwind cannot split a CSS variable into channels, so the alpha is applied
 * by mixing the colour with transparent instead.
 */
const withAlpha = (colors: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(colors).map(([name, value]) => [
      name,
      `color-mix(in srgb, ${value} calc(<alpha-value> * 100%), transparent)`,
    ]),
  );

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/theme/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: withAlpha({
          // Text
          ink: "var(--brand-ink, #1e1a1b)",
          "muted-ink": "var(--brand-muted-ink, #6b5f61)",
          "faint-ink": "var(--brand-faint-ink, #9d8f91)",

          // Brand
          DEFAULT: "var(--brand-primary, #d6001c)",
          primary: "var(--brand-primary, #d6001c)",
          "primary-hover": "var(--brand-primary-hover, #b30018)",
          secondary: "var(--brand-secondary, #1e1a1b)",
          accent: "var(--brand-accent, #64a70b)",

          // Semantic. Ratings green, discounts orange, scarcity red — the
          // conventions shoppers read pre-attentively.
          rating: "var(--brand-rating, #d99a00)",
          success: "var(--brand-success, #2f7d5b)",
          discount: "var(--brand-discount, #d6001c)",
          urgent: "var(--brand-urgent, #c8341f)",
          danger: "var(--brand-danger, #c8341f)",
          warning: "var(--brand-warning, #b26b00)",

          // Tinted panels and hairlines for message states, so an alert box
          // never has to reach for a raw palette class.
          "danger-surface": "var(--brand-danger-surface, #fdf0f0)",
          "danger-border": "var(--brand-danger-border, #f6d6d8)",
          "warning-surface": "var(--brand-warning-surface, #fdf6e8)",
          "warning-border": "var(--brand-warning-border, #f2e2c2)",

          // Logo palette and the header tint.
          rose: "var(--brand-rose, #d6001c)",
          cherry: "var(--brand-cherry, #d6001c)",
          leaf: "var(--brand-leaf, #64a70b)",
          "leaf-deep": "var(--brand-leaf-deep, #3d6b05)",
          coral: "var(--brand-coral, #ffb3bd)",
          ivory: "var(--brand-ivory, #fffaf5)",
          tint: "var(--brand-tint, #fff0f1)",
          forest: "var(--brand-forest, #243020)",
          brass: "var(--brand-brass, #b08a4f)",
          "brass-deep": "var(--brand-brass-deep, #866636)",
          "brass-light": "var(--brand-brass-light, #dcc49a)",
          sage: "var(--brand-sage, #79915c)",

          // Surfaces
          surface: "var(--brand-surface, #ffffff)",
          subtle: "var(--brand-subtle, #fff8f3)",
          muted: "var(--brand-muted, #fdf0e8)",
          border: "var(--brand-border, #f1e5df)",
          "border-strong": "var(--brand-border-strong, #e2cfc7)",

          // Tint ramp, kept for components that expect numeric steps.
          50: "var(--brand-50, #fff1f4)",
          100: "var(--brand-100, #ffe0e7)",
          200: "var(--brand-200, #ffc6d3)",
          300: "var(--brand-300, #ff9db3)",
          400: "var(--brand-400, #fb6a8d)",
          500: "var(--brand-500, #f5325b)",
          600: "var(--brand-600, #e11d48)",
          700: "var(--brand-700, #be123c)",
          800: "var(--brand-800, #9f1239)",
          900: "var(--brand-900, #881337)",
          950: "var(--brand-950, #4c0519)",
        }),
        // Pastel grounds that echo the garments.
        candy: withAlpha({
          blush: "var(--candy-blush, #ffe4e8)",
          peach: "var(--candy-peach, #ffe6d8)",
          butter: "var(--candy-butter, #fff3c4)",
          mint: "var(--candy-mint, #e0f2d6)",
          sky: "var(--candy-sky, #ddeeff)",
          lilac: "var(--candy-lilac, #ece4ff)",
        }),
        // The admin is written in Tailwind's slate and emerald; both resolve
        // to brand values (warm neutrals, the logo's leaf green) so the
        // dashboard wears the brand without rewriting every class.
        slate: withAlpha({
          50: "var(--slate-50)",
          100: "var(--slate-100)",
          200: "var(--slate-200)",
          300: "var(--slate-300)",
          400: "var(--slate-400)",
          500: "var(--slate-500)",
          600: "var(--slate-600)",
          700: "var(--slate-700)",
          800: "var(--slate-800)",
          900: "var(--slate-900)",
          950: "var(--slate-950)",
        }),
        emerald: withAlpha({
          50: "var(--emerald-50)",
          100: "var(--emerald-100)",
          200: "var(--emerald-200)",
          300: "var(--emerald-300)",
          400: "var(--emerald-400)",
          500: "var(--emerald-500)",
          600: "var(--emerald-600)",
          700: "var(--emerald-700)",
          800: "var(--emerald-800)",
          900: "var(--emerald-900)",
          950: "var(--emerald-950)",
        }),
      },
      borderRadius: {
        // Squarer than the SaaS default. Marketplace UI is not pill-shaped, and
        // over-rounding every surface is a large part of "looks generic".
        brand: "var(--brand-radius, 12px)",
        "brand-sm": "var(--brand-radius-sm, 8px)",
        "brand-lg": "var(--brand-radius-lg, 18px)",
        "brand-xl": "var(--brand-radius-xl, 28px)",
        "brand-full": "var(--brand-radius-full, 9999px)",
      },
      fontFamily: {
        // "Currency Signs" covers only the dirham sign (see globals.css), so
        // listing it first changes no other character.
        heading: ["'Currency Signs'", "var(--font-heading, Georgia, serif)"],
        body: ["'Currency Signs'", "var(--font-body, system-ui, sans-serif)"],
        // The logotype only. Kept separate so a client can run conventional
        // marketplace interface type without giving up its own wordmark.
        wordmark: ["var(--font-wordmark, Georgia, serif)"],
      },
      fontSize: {
        // Dense marketplace scale: product metadata lives between 11 and 14px.
        "2xs": ["10px", { lineHeight: "14px" }],
      },
      keyframes: {
        // Doodles drift a few pixels, like something drawn on paper.
        bob: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-4deg)" },
          "50%": { transform: "rotate(4deg)" },
        },
        // The hero ticker: the item list is rendered twice, so sliding by
        // half its width loops without a visible seam.
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        // The same loop travelling left to right, for the brand logos.
        "marquee-reverse": {
          from: { transform: "translateX(-50%)" },
          to: { transform: "translateX(0)" },
        },
        // The hero slider's progress dash fills over each slide's time.
        progress: {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
        // Decorative sparkles on offer banners: a slow pulse and turn.
        twinkle: {
          "0%, 100%": { opacity: "0.25", transform: "scale(0.6) rotate(0deg)" },
          "50%": { opacity: "1", transform: "scale(1) rotate(45deg)" },
        },
        // A streak of light sweeping across a banner, then a short rest.
        glare: {
          "0%": { transform: "translateX(-160%) skewX(-22deg)" },
          "70%, 100%": { transform: "translateX(520%) skewX(-22deg)" },
        },
        // A slow glossy shimmer drifting back and forth over a surface.
        sheen: {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
      },
      animation: {
        bob: "bob 5s ease-in-out infinite",
        wiggle: "wiggle 6s ease-in-out infinite",
        marquee: "marquee 28s linear infinite",
        "marquee-reverse": "marquee-reverse 120s linear infinite",
        progress: "progress 6s linear forwards",
        twinkle: "twinkle 2.8s ease-in-out infinite",
        glare: "glare 3.6s cubic-bezier(0.45, 0, 0.25, 1) infinite",
        sheen: "sheen 7s ease-in-out infinite",
      },
      boxShadow: {
        // Cedar's lift for cards on hover, warm-tinted.
        lift: "0 14px 30px -14px rgba(122, 10, 25, 0.28)",
        // Shallow and tight. Big soft shadows read as cards floating in space,
        // which fights the dense grid a catalog needs.
        subtle: "0 1px 2px 0 rgba(40, 44, 63, 0.04)",
        card: "0 1px 4px 0 rgba(40, 44, 63, 0.08)",
        float: "0 4px 12px -2px rgba(40, 44, 63, 0.12)",
        elevated: "0 8px 24px -4px rgba(40, 44, 63, 0.16)",
        // The upward shadow used by sticky bottom bars.
        "bar-up": "0 -4px 16px rgba(40, 44, 63, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
