// Columns: formats and links

// Columns at the lowest level (inside grouped headers)
export function flattenColumns(columns) {
  const res = [];
  (columns || []).forEach((col) => {
    if (Array.isArray(col.columns)) res.push(...flattenColumns(col.columns));
    else res.push(col);
  });
  return res;
}

// Formatters created in R with format_number(), format_date(), ...
function createFormatter(field, spec) {
  const na = spec.na !== undefined ? spec.na : "";
  const prefix = spec.prefix || "";
  const suffix = spec.suffix || "";
  const locale = spec.locale || undefined;
  const options = spec.options || {};
  let format;
  if (spec.vtabler_format === "date") {
    const formatter = new Intl.DateTimeFormat(locale, options);
    // dates without time are displayed in UTC, otherwise the day can change
    const utcFormatter = options.timeZone
      ? formatter
      : new Intl.DateTimeFormat(locale, Object.assign({ timeZone: "UTC" }, options));
    format = (value) => {
      const isDateOnly = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
      const date = new Date(value);
      if (isNaN(date.getTime())) return value;
      return (isDateOnly ? utcFormatter : formatter).format(date);
    };
  } else {
    const formatter = new Intl.NumberFormat(locale, options);
    format = (value) => {
      const number = typeof value === "number" ? value : Number(value);
      if (isNaN(number)) return value;
      return formatter.format(number);
    };
  }
  return (record) => {
    const value = record ? record[field] : undefined;
    if (value === null || value === undefined || value === "") return na;
    return prefix + format(value) + suffix;
  };
}

const SAFE_PROTOCOLS = ["http:", "https:", "mailto:", "tel:", "ftp:"];

// Resolve relative URLs and refuse protocols that can run code (javascript:, data:, ...)
function isSafeUrl(url) {
  try {
    const protocol = new URL(url, document.baseURI).protocol;
    // "file:" for relative links in a page opened from disk
    return SAFE_PROTOCOLS.indexOf(protocol) >= 0 || (protocol === "file:" && window.location.protocol === "file:");
  } catch (e) {
    return false;
  }
}

// URLs from the template of vcol_link(): values are encoded, except a variable at the
// beginning of the template (the URL itself, or its first part) and "/" in the path
function createLink(template) {
  const queryStart = template.search(/[?#]/);
  return (record) => {
    const url = template.replace(/\{\s*(\S+?)\s*\}/g, (match, key, offset) => {
      const value = record[key];
      if (value === null || value === undefined) return "";
      if (offset === 0) return String(value);
      const encoded = encodeURIComponent(String(value));
      return queryStart >= 0 && offset > queryStart ? encoded : encoded.replace(/%2F/g, "/");
    });
    if (!isSafeUrl(url)) {
      console.warn("vtabler: link not opened, protocol not allowed: " + url);
      return "";
    }
    return url;
  };
}

export function prepareColumns(columns) {
  flattenColumns(columns).forEach((col) => {
    if (col.cellType === "link" && typeof col.templateLink === "string") {
      col.templateLink = createLink(col.templateLink);
    }
    const spec = col.fieldFormat;
    if (spec && typeof spec === "object" && spec.vtabler_format !== undefined) {
      col.fieldFormat = createFormatter(col.field, spec);
    }
  });
  return columns;
}
