const { colors } = require("./src/theme/colors");
const { cssVars, hasAlpha } = require("./src/theme/css-vars");

const themeColors = Object.fromEntries(
  Object.keys(colors).map((token) => [
    token,
    hasAlpha(token)
      ? `rgb(var(--color-${token}) / var(--color-${token}-alpha))`
      : `rgb(var(--color-${token}) / <alpha-value>)`,
  ]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: themeColors,
      spacing: { xs: "6px", sm: "10px", md: "14px", lg: "18px", xl: "24px" },
      borderRadius: { sm: "12px", md: "18px", lg: "24px", full: "999px" },
      fontFamily: {
        display: ["BricolageGrotesque_800ExtraBold"],
        "display-bold": ["BricolageGrotesque_700Bold"],
        sans: ["Inter_400Regular"],
        "sans-semibold": ["Inter_600SemiBold"],
        "sans-bold": ["Inter_700Bold"],
        bubble: ["Kalam_700Bold"],
        scripture: ["Literata_400Regular"],
      },
      fontSize: {
        "display-xl": [
          "46px",
          { lineHeight: "45px", letterSpacing: "-0.92px" },
        ],
        "display-l": ["32px", { lineHeight: "35px" }],
        "heading-m": ["22px", { lineHeight: "26px" }],
        "heading-s": ["17px", { lineHeight: "22px" }],
        "body-l": ["16px", { lineHeight: "24px" }],
        "body-m": ["14px", { lineHeight: "21px" }],
        "label-m": ["14px", { lineHeight: "18px" }],
        caption: ["12px", { lineHeight: "17px" }],
        overline: ["12px", { lineHeight: "16px", letterSpacing: "0.72px" }],
        bubble: ["16px", { lineHeight: "21px" }],
        scripture: ["17px", { lineHeight: "29px" }],
      },
    },
  },
  plugins: [({ addBase }) => addBase({ ":root": cssVars("light") })],
};
