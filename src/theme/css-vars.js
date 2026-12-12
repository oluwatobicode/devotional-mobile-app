// Turns the colours in colors.js into CSS variables for NativeWind.
//
// Every colour becomes `--color-<token>` holding "r g b" (e.g. "246 243 231"),
// which is the format NativeWind needs for opacity modifiers like `bg-bg-card/50`.
// Colours that have their own transparency in Figma (the alpha/*, surface/* and
// shadow/* tokens) also get `--color-<token>-alpha`.

const { colors } = require("./colors");

/** "#1d1d1b8c" → { rgb: "29 29 27", alpha: 0.55 } */
function parseHex(hex) {
  const n = (i) => parseInt(hex.slice(i, i + 2), 16);
  const alpha = hex.length === 9 ? Math.round((n(7) / 255) * 100) / 100 : 1;
  return { rgb: `${n(1)} ${n(3)} ${n(5)}`, alpha };
}

/** True when the token is see-through in either mode. */
function hasAlpha(token) {
  const { light, dark } = colors[token];
  return light.length === 9 || dark.length === 9;
}

/**
 * All colour variables for one mode.
 * @param {"light" | "dark"} mode
 * @returns {Record<string, string>}
 */
function cssVars(mode) {
  /** @type {Record<string, string>} */
  const vars = {};
  for (const token of Object.keys(colors)) {
    const { rgb, alpha } = parseHex(colors[token][mode]);
    vars[`--color-${token}`] = rgb;
    if (hasAlpha(token)) vars[`--color-${token}-alpha`] = String(alpha);
  }
  return vars;
}

module.exports = { cssVars, hasAlpha };
