// Themes: colors, theme specification sent by R, Bootstrap theme

import * as VTable from "@visactor/vtable";

const BASE_THEMES = ["default", "arco", "bright", "dark", "simplify", "bootstrap"];

// Body background of built-in themes, used when only stripes are customized
const BASE_BODY_BG = { dark: "#282a2e", default: "#FDFDFD" };

let colorCtx = null;

// Parse any CSS color to [r, g, b, a]
function parseColor(color) {
  if (colorCtx === null) colorCtx = document.createElement("canvas").getContext("2d");
  colorCtx.fillStyle = "#000000";
  colorCtx.fillStyle = color;
  const c = colorCtx.fillStyle;
  if (c[0] === "#") {
    return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 1];
  }
  const m = c.match(/[\d.]+/g) || [0, 0, 0, 1];
  return [+m[0], +m[1], +m[2], m[3] !== undefined ? +m[3] : 1];
}

function withAlpha(color, alpha) {
  const [r, g, b, a] = parseColor(color);
  return "rgba(" + r + ", " + g + ", " + b + ", " + alpha * a + ")";
}

// Mix color1 into color2 with weight w
function mixColors(color1, color2, w) {
  const c1 = parseColor(color1);
  const c2 = parseColor(color2);
  const ch = (i) => Math.round(c1[i] * w + c2[i] * (1 - w));
  return "rgb(" + ch(0) + ", " + ch(1) + ", " + ch(2) + ")";
}

// Remove undefined values and empty objects
function clean(obj) {
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) return obj;
  const res = {};
  Object.keys(obj).forEach((key) => {
    const value = clean(obj[key]);
    if (value === undefined) return;
    if (value !== null && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length < 1) return;
    res[key] = value;
  });
  return res;
}

// Colors and font from Bootstrap CSS variables
function bootstrapParams(el) {
  const cs = getComputedStyle(el);
  const v = (name) => cs.getPropertyValue(name).trim();
  const bg = v("--bs-body-bg");
  if (!bg) {
    console.warn("vtabler: Bootstrap CSS variables not found, using default theme.");
    return null;
  }
  const fg = v("--bs-body-color") || "#212529";
  return {
    fontFamily: v("--bs-body-font-family") || v("--bs-font-sans-serif") || undefined,
    color: fg,
    bgColor: bg,
    stripeColor: v("--bs-tertiary-bg") || mixColors(fg, bg, 0.03),
    headerColor: v("--bs-emphasis-color") || fg,
    headerBgColor: v("--bs-secondary-bg") || mixColors(fg, bg, 0.07),
    borderColor: v("--bs-border-color") || mixColors(fg, bg, 0.15),
    accent: v("--bs-primary") || fg
  };
}

// Convert parameters of vtable_theme() to VTable theme properties
function paramsToTheme(p, base) {
  const font = { fontFamily: p.fontFamily, fontSize: p.fontSize };
  let bodyBg = p.bgColor;
  if (p.stripeColor !== undefined) {
    const bg = p.bgColor || BASE_BODY_BG[base] || "#FFFFFF";
    if (p.stripeColor === "none") {
      bodyBg = bg;
    } else {
      const stripe = p.stripeColor;
      bodyBg = (args) => ((args.row - args.table.frozenRowCount) & 1 ? stripe : bg);
    }
  }
  const accent = p.accent;
  const hover = accent
    ? {
        cellBgColor: withAlpha(accent, 0.18),
        inlineRowBgColor: withAlpha(accent, 0.06),
        inlineColumnBgColor: withAlpha(accent, 0.06)
      }
    : undefined;
  const header = Object.assign({}, font, {
    color: p.headerColor || p.color,
    bgColor: p.headerBgColor,
    borderColor: p.borderColor,
    hover: hover
  });
  return clean({
    underlayBackgroundColor: p.bgColor,
    defaultStyle: Object.assign({}, font, { color: p.color, borderColor: p.borderColor }),
    headerStyle: header,
    cornerHeaderStyle: header,
    bodyStyle: Object.assign({}, font, {
      color: p.color,
      bgColor: bodyBg,
      borderColor: p.borderColor,
      hover: hover
    }),
    groupTitleStyle: Object.assign({}, font, { color: p.color, bgColor: p.bgColor, borderColor: p.borderColor }),
    frameStyle: { borderColor: p.borderColor },
    selectionStyle: accent ? { cellBgColor: withAlpha(accent, 0.15), cellBorderColor: accent } : undefined,
    columnResize: accent ? { lineColor: accent, bgColor: withAlpha(accent, 0.25) } : undefined,
    checkboxStyle: {
      checkedFill: accent,
      checkedStroke: accent,
      defaultFill: p.bgColor,
      defaultStroke: p.borderColor
    },
    radioStyle: {
      checkedFill: accent,
      checkedStroke: accent,
      defaultFill: p.bgColor,
      defaultStroke: p.borderColor
    },
    switchStyle: accent ? { checkedFill: accent } : undefined,
    tooltipStyle: { fontFamily: p.fontFamily },
    // sort icons (inactive / active) and group collapse/expand icons
    functionalIconsStyle: {
      sort_color: p.headerColor || p.color,
      sort_color_2: accent,
      collapse_color: p.color,
      expand_color: p.color
    }
  });
}

// Resolve theme from R: name of a theme, object from vtable_theme() or list of properties.
// Returns {theme, bootstrap} where bootstrap indicates the theme depends on page CSS.
function resolveTheme(spec, el) {
  if (spec === null || spec === undefined) return { theme: undefined, bootstrap: false };
  if (typeof spec === "string") {
    const name = spec.toLowerCase();
    if (BASE_THEMES.indexOf(name) < 0) {
      console.warn("vtabler: unknown theme '" + spec + "', using default theme.");
      return { theme: undefined, bootstrap: false };
    }
    spec = { vtabler_theme: name, params: {}, theme: {} };
  }
  if (spec.vtabler_theme === undefined) {
    return { theme: spec, bootstrap: false };
  }
  const base = spec.vtabler_theme;
  const isBootstrap = base === "bootstrap";
  let theme = VTable.themes[isBootstrap ? "DEFAULT" : base.toUpperCase()] || VTable.themes.DEFAULT;
  let params = Object.assign({}, spec.params || {});
  if (isBootstrap) {
    params = Object.assign(bootstrapParams(el) || {}, params);
  }
  theme = theme.extends(paramsToTheme(params, isBootstrap ? "default" : base));
  if (spec.theme && !Array.isArray(spec.theme) && Object.keys(spec.theme).length > 0) {
    theme = theme.extends(spec.theme);
  }
  return { theme: theme, bootstrap: isBootstrap };
}

// Theme of a table. With a Bootstrap theme, the table is updated when the theme
// of the page changes (e.g. dark mode)
export function createThemeManager(ctx) {
  let spec;
  let observer = null;

  const observe = (enable) => {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (!enable || typeof MutationObserver === "undefined") return;
    let pending = false;
    observer = new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        if (!ctx.table) return;
        const resolved = resolveTheme(spec, ctx.el);
        if (resolved.theme !== undefined) ctx.table.updateTheme(resolved.theme);
      });
    });
    const opts = { attributes: true, attributeFilter: ["data-bs-theme", "class", "style"] };
    observer.observe(document.documentElement, opts);
    if (document.body) observer.observe(document.body, opts);
  };

  return {
    // Set the theme sent by R and return the VTable one, undefined for the default theme
    set: (newSpec) => {
      spec = newSpec;
      const resolved = resolveTheme(spec, ctx.el);
      observe(resolved.bootstrap);
      return resolved.theme;
    }
  };
}
