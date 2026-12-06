import { readFile, writeFile } from "node:fs/promises";

const sourceFile = new URL("./quiet-graphite.json", import.meta.url);

const palettes = [
  {
    id: "ember",
    name: "Quiet Graphite Ember",
    hue: 20,
    codeHue: 12,
    secondaryHue: 38,
  },
  {
    id: "moss",
    name: "Quiet Graphite Moss",
    hue: 146,
    codeHue: 128,
    secondaryHue: 84,
  },
  {
    id: "azure",
    name: "Quiet Graphite Azure",
    hue: 207,
    codeHue: 218,
    secondaryHue: 265,
  },
  {
    id: "plum",
    name: "Quiet Graphite Plum",
    hue: 286,
    codeHue: 274,
    secondaryHue: 330,
  },
];

const accentRoles = new Set([
  "accent",
  "focus",
  "messageAction",
  "terminalCursor",
  "accentSurface",
  "messageActionHover",
]);

const accentForegroundRoles = new Set([
  "accentForeground",
  "accentSurfaceForeground",
  "messageActionForeground",
]);

const surfaceRoles = new Set([
  "canvas",
  "chrome",
  "toolbar",
  "sidebar",
  "surface",
  "surfaceRaised",
  "surfaceOverlay",
  "secondary",
  "muted",
  "input",
  "toolbarControl",
  "sidebarControlSurface",
  "toolbarControlHover",
  "sidebarRowHover",
  "sidebarRowActive",
  "sidebarRowSelected",
  "messageSurface",
]);

const borderRoles = new Set([
  "border",
  "sidebarBorder",
  "toolbarBorder",
]);

const textRoles = new Set([
  "text",
  "textMuted",
  "mutedForeground",
  "placeholder",
  "iconMuted",
  "secondaryLabel",
  "toolbarForeground",
  "toolbarControlForeground",
  "sidebarForeground",
  "sidebarMutedForeground",
  "messageForeground",
  "secondaryForeground",
]);

const codeRoles = new Set([
  "codeBackground",
  "codeForeground",
  "terminalBackground",
  "terminalForeground",
  "terminalSelection",
  "terminalScrollbar",
  "terminalScrollbarHover",
]);

const semanticRoles = {
  error: { hue: 5, saturation: 58 },
  errorForeground: { hue: 5, saturation: 56 },
  errorSurface: { hue: 5, saturation: 30 },
  warning: { hue: 34, saturation: 62 },
  warningForeground: { hue: 34, saturation: 58 },
  warningSurface: { hue: 34, saturation: 30 },
  update: { hue: 215, saturation: 54 },
  updateForeground: { hue: 215, saturation: 50 },
  updateSurface: { hue: 215, saturation: 28 },
  searchMatchBackground: { hue: 47, saturation: 58 },
  searchMatchForeground: { hue: 42, saturation: 58 },
  searchMatchActiveBackground: { hue: 42, saturation: 68 },
  searchMatchActiveForeground: { hue: 38, saturation: 66 },
};

function hexToHsl(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  const red = ((value >> 16) & 0xff) / 255;
  const green = ((value >> 8) & 0xff) / 255;
  const blue = (value & 0xff) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;

  if (max === min) return [0, 0, lightness * 100];

  const delta = max - min;
  const saturation = lightness > 0.5
    ? delta / (2 - max - min)
    : delta / (max + min);
  let hue;

  if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;

  return [hue * 60, saturation * 100, lightness * 100];
}

function hueToRgb(p, q, t) {
  let value = t;
  if (value < 0) value += 1;
  if (value > 1) value -= 1;
  if (value < 1 / 6) return p + (q - p) * 6 * value;
  if (value < 1 / 2) return q;
  if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
  return p;
}

function hslToHex(hue, saturation, lightness) {
  const h = ((hue % 360) + 360) % 360 / 360;
  const s = Math.max(0, Math.min(100, saturation)) / 100;
  const l = Math.max(0, Math.min(100, lightness)) / 100;

  if (s === 0) {
    const gray = Math.round(l * 255).toString(16).padStart(2, "0");
    return `#${gray}${gray}${gray}`;
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const red = hueToRgb(p, q, h + 1 / 3);
  const green = hueToRgb(p, q, h);
  const blue = hueToRgb(p, q, h - 1 / 3);
  return `#${[red, green, blue].map((channel) => Math.round(channel * 255).toString(16).padStart(2, "0")).join("")}`;
}

function recolorRole(role, value, palette, mode) {
  const [originalHue, originalSaturation, lightness] = hexToHsl(value);
  const dark = mode === "dark";
  const semantic = semanticRoles[role];

  if (semantic) return hslToHex(semantic.hue, semantic.saturation, lightness);

  if (accentRoles.has(role)) {
    const saturation = role === "focus" ? 32 : (dark ? 52 : 58);
    return hslToHex(palette.hue, saturation, lightness);
  }

  if (accentForegroundRoles.has(role)) {
    return hslToHex(palette.hue, Math.max(originalSaturation, 28), lightness);
  }

  if (codeRoles.has(role)) {
    const saturation = role.includes("Foreground") ? 14 : 12;
    return hslToHex(palette.codeHue, saturation, lightness);
  }

  if (surfaceRoles.has(role)) {
    const saturation = dark ? 13 : 10;
    const hue = role.includes("Row") || role === "messageSurface" ? palette.hue : palette.codeHue;
    return hslToHex(hue, saturation, lightness);
  }

  if (borderRoles.has(role)) {
    return hslToHex(palette.hue, dark ? 17 : 12, lightness);
  }

  if (textRoles.has(role)) {
    return hslToHex(palette.codeHue, Math.max(originalSaturation, dark ? 9 : 7), lightness);
  }

  if (role === "secondaryLabel") {
    return hslToHex(palette.secondaryHue, 22, lightness);
  }

  return hslToHex(originalHue, originalSaturation, lightness);
}

function recolorColors(colors, palette, mode) {
  return Object.fromEntries(
    Object.entries(colors).map(([role, value]) => [role, recolorRole(role, value, palette, mode)]),
  );
}

const source = JSON.parse(await readFile(sourceFile, "utf8"));

for (const palette of palettes) {
  const theme = {
    ...source,
    name: palette.name,
    colors: recolorColors(source.colors, palette, "light"),
    variants: {
      dark: recolorColors(source.variants.dark, palette, "dark"),
    },
  };
  const outputFile = new URL(`./quiet-graphite-${palette.id}.json`, import.meta.url);
  await writeFile(outputFile, `${JSON.stringify(theme, null, 2)}\n`);
  console.log(`Created ${outputFile.pathname}`);
}
