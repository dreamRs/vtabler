import "widgets";
import * as VTable from "@visactor/vtable";
import { InputEditor, DateInputEditor, ListEditor, TextAreaEditor } from "@visactor/vtable-editors";
import { ContextMenuPlugin } from "vtable-plugins-es/context-menu";
import { ExcelEditCellKeyboardPlugin } from "vtable-plugins-es/excel-edit-cell-keyboard";
import { flattenColumns, FilterPopup, filterSpecs, setHeaderIcons, makePredicate, activeFilters, isFilterIcon } from "./filters";

// used by the optional Excel export bundle (vtabler-excel.js)
window.vtablerVTable = VTable;

// ---- Themes ----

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

// Records come column-wise from R (an object of arrays, one per variable):
// one object per row (faster than HTMLWidgets.dataframeToD3() for large data)
function toRecords(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const keys = Object.keys(data);
  if (keys.length < 1) return [];
  const columns = keys.map((key) => (Array.isArray(data[key]) ? data[key] : [data[key]]));
  const n = columns[0].length;
  const p = keys.length;
  const records = new Array(n);
  for (let i = 0; i < n; i++) {
    const record = {};
    for (let j = 0; j < p; j++) record[keys[j]] = columns[j][i];
    records[i] = record;
  }
  return records;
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

function prepareColumns(columns) {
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

// Sparkline cells: arrays of numbers -> arrays of {x, y}
function prepareRecords(records, columns) {
  const sparklines = flattenColumns(columns)
    .filter((col) => col.cellType === "sparkline")
    .map((col) => col.field);
  if (sparklines.length < 1) return records;
  return records.map((record) => {
    const res = Object.assign({}, record);
    sparklines.forEach((field) => {
      const values = res[field];
      if (Array.isArray(values) && values.length > 0 && typeof values[0] !== "object") {
        res[field] = values.map((y, i) => ({ x: i + 1, y: y }));
      } else if (values === null || values === undefined) {
        res[field] = [];
      }
    });
    return res;
  });
}

// Body rows of the table, with the record and its row id
function forEachBodyRow(table, col, callback) {
  for (let row = table.columnHeaderLevelCount; row < table.rowCount; row++) {
    const record = table.getRecordByCell(col, row);
    if (record && !record.vtableMerge) {
      callback(row, record);
    }
  }
}

function getSelectionColumn(table, field) {
  const index = table.options.columns.findIndex((col) => col.field === field);
  return Math.max(index, 0);
}

// Checkbox selection without grouping ("fast" selection):
// VTable computes the state of the "select all" header checkbox from all records
// when it is created, at each setRecords() and filter (about 33 us per row), and again
// for each row checked by API. Here the header checkbox starts unchecked (checked: false),
// VTable's checkbox cascade is disabled, and vtabler updates rows and header itself.
// Checkbox states are indexed on records of the data source (filtered records),
// keys are the indices of these records as strings.
function fastSelection(x) {
  return x.selectionType === "checkbox" && x.fastSelection === true;
}

function filteredRecords(table) {
  return table.getFilteredRecords ? table.getFilteredRecords() : table.records;
}

function checkedIndices(table, field) {
  const indices = [];
  table.stateManager.checkedState.forEach((state, key) => {
    if (state && state[field] === true) indices.push(Number(key));
  });
  return indices;
}

function setHeaderSelectionState(table, x, state) {
  const field = x.selectionField;
  table.stateManager.headerCheckedState[field] = state;
  const col = getSelectionColumn(table, field);
  for (let row = 0; row < table.columnHeaderLevelCount; row++) {
    table.scenegraph.updateHeaderCheckboxCellState(col, row, state);
  }
}

function updateHeaderSelection(table, x) {
  const n = filteredRecords(table).length;
  const k = checkedIndices(table, x.selectionField).length;
  setHeaderSelectionState(table, x, n > 0 && k === n ? true : k > 0 ? "indeterminate" : false);
}

// Check (or uncheck) records by index in data source, all records if indices is null
function setCheckedRecords(table, x, checked, indices) {
  const field = x.selectionField;
  const state = table.stateManager.checkedState;
  const set = (i) => {
    const key = String(i);
    const s = state.get(key);
    if (s) s[field] = checked;
    else state.set(key, { [field]: checked });
  };
  if (indices === null) {
    const n = filteredRecords(table).length;
    for (let i = 0; i < n; i++) set(i);
  } else {
    indices.forEach(set);
  }
}

// Row ids (indices in original data) of selected rows
function getSelection(table, x) {
  const field = x.selectionField;
  const rowid = x.rowidField;
  const col = getSelectionColumn(table, field);
  const selected = [];
  if (x.selectionType === "radio") {
    forEachBodyRow(table, col, (row, record) => {
      if (table.getCellRadioState(col, row) === true) selected.push(record[rowid]);
    });
    return selected.length > 0 ? selected[0] : null;
  }
  if (fastSelection(x)) {
    const records = filteredRecords(table);
    checkedIndices(table, field).forEach((i) => {
      if (records[i] !== undefined) selected.push(records[i][rowid]);
    });
    return selected.length > 0 ? selected.sort((a, b) => a - b) : null;
  }
  // Checkbox states are indexed on records of the data source (filtered),
  // for grouped tables on the original records
  const state = table.getCheckboxState(field) || [];
  const records = table.options.groupBy ? table.options.records : table.getFilteredRecords();
  state.forEach((checked, index) => {
    if (checked === true && records[index] !== undefined) {
      selected.push(records[index][rowid]);
    }
  });
  return selected.length > 0 ? selected.sort((a, b) => a - b) : null;
}

function setSelection(table, x, rows) {
  const field = x.selectionField;
  const rowid = x.rowidField;
  const col = getSelectionColumn(table, field);
  const ids = new Set(rows);
  if (x.selectionType === "radio") {
    clearSelection(table, x);
    let target = null;
    forEachBodyRow(table, col, (row, record) => {
      if (target === null && ids.has(record[rowid])) target = row;
    });
    if (target !== null) {
      const dataIndex = table.dataSource.getIndexKey(table.getRecordShowIndexByCell(col, target));
      table.stateManager.radioState[field] = dataIndex;
      table.renderWithRecreateCells();
    }
    return;
  }
  if (fastSelection(x)) {
    setCheckedRecords(table, x, false, null);
    const indices = [];
    filteredRecords(table).forEach((record, i) => {
      if (record && ids.has(record[rowid])) indices.push(i);
    });
    setCheckedRecords(table, x, true, indices);
    updateHeaderSelection(table, x);
    table.renderWithRecreateCells();
    return;
  }
  table.clearCheckboxState(field);
  forEachBodyRow(table, col, (row, record) => {
    if (ids.has(record[rowid])) {
      table.setCellCheckboxStateByRecordIndex(table.getRecordIndexByCell(col, row), field, true);
    }
  });
  table.renderWithRecreateCells();
}

function clearSelection(table, x) {
  const field = x.selectionField;
  if (x.selectionType === "radio") {
    delete table.stateManager.radioState[field];
  } else if (fastSelection(x)) {
    setCheckedRecords(table, x, false, null);
    setHeaderSelectionState(table, x, false);
  } else {
    table.clearCheckboxState(field);
  }
  table.renderWithRecreateCells();
}

function getSortState(table) {
  let state = table.sortState;
  if (!state) return null;
  if (!Array.isArray(state)) state = [state];
  state = state.filter((s) => s && s.field !== undefined && s.order && s.order !== "normal");
  if (state.length < 1) return null;
  // sent as {field: [...], order: [...]}, i.e. a list of two character vectors in R
  return {
    field: state.map((s) => s.field),
    order: state.map((s) => s.order)
  };
}

function evalFunction(code) {
  return new Function("return (" + code + ");")();
}


// ---- Editors ----

// Convert an edited value (string) to the type of the column.
// Returns null for empty values and NaN for invalid ones.
function convertValue(value, type) {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") value = String(value);
  const v = value.trim();
  if (v === "" || v === "NA") return null;
  switch (type) {
    case "numeric":
    case "integer": {
      // accept a comma as decimal separator if there is no dot
      const n = Number(v.indexOf(".") < 0 ? v.replace(",", ".") : v);
      if (isNaN(n)) return NaN;
      if (type === "integer" && !Number.isInteger(n)) return NaN;
      return n;
    }
    case "logical":
      if (/^(true|t|yes|1)$/i.test(v)) return true;
      if (/^(false|f|no|0)$/i.test(v)) return false;
      return NaN;
    case "date":
      return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v).getTime()) ? v : NaN;
    default:
      return value;
  }
}

function isInvalid(value) {
  return typeof value === "number" && isNaN(value);
}

// Add type conversion and validation to an editor class
function typed(EditorClass) {
  return class extends EditorClass {
    constructor(config, type, validate) {
      super(config);
      this.vtablerType = type;
      this.vtablerValidate = validate;
    }
    onStart(context) {
      // show values as text in editors (e.g. TRUE/FALSE in list editor)
      let value = context.value;
      // editing started by typing: VTable gives an empty value, right for text inputs (the text
      // is replaced), but lists and dates must start from the current value or it would be lost
      if (value === "" && this.keepsValue && context.table) {
        value = context.table.getCellOriginValue(context.col, context.row);
      }
      const text = value === null || value === undefined ? "" : (typeof value === "boolean" ? String(value).toUpperCase() : value);
      super.onStart(Object.assign({}, context, { value: text }));
    }
    getValue() {
      return convertValue(super.getValue(), this.vtablerType);
    }
    validateValue(newValue, oldValue, position, table) {
      // incomplete date: the input has no value but is not empty
      const incomplete = !!(this.element && this.element.validity && this.element.validity.badInput);
      let valid = !incomplete && !isInvalid(newValue);
      if (valid && typeof this.vtablerValidate === "function") {
        const record = table ? table.getRecordByCell(position.col, position.row) : undefined;
        try {
          valid = this.vtablerValidate(newValue, oldValue, record) !== false;
        } catch (e) {
          console.error("vtabler: error in validate function:", e);
          valid = false;
        }
      }
      // invalid values are rejected: previous value is restored
      return valid ? true : "invalidate-exit";
    }
  };
}

// Spreadsheet-like keyboard, based on VTable's ExcelEditCellKeyboardPlugin (plugin lifecycle),
// with its own key handling because the original one:
// - never matches arrow keys (lower-cased key compared to "arrowLeft", ...),
// - validates text areas on Shift+Enter (new line in VTable's text area editor),
// - does not remove its keydown listener in release() (listeners pile up at each render).
const KEY_MOVES = {
  enter: [0, 1], tab: [1, 0],
  arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1]
};

class ExcelKeyboardPlugin extends ExcelEditCellKeyboardPlugin {
  bindEvent() {
    this.onKeyDown = (event) => this.handleKeyDown(event);
    document.addEventListener("keydown", this.onKeyDown, true);
  }
  release() {
    document.removeEventListener("keydown", this.onKeyDown, true);
  }
  tableHasFocus() {
    const table = this.table;
    const active = document.activeElement;
    if (active === table.getElement()) return true;
    const editors = table.editorManager.cacheLastSelectedCellEditor || {};
    return Object.values(editors).some((editor) => {
      return typeof editor.getInputElement === "function" && editor.getInputElement() === active;
    });
  }
  moveTo(col, row) {
    const table = this.table;
    col = Math.max(0, Math.min(table.colCount - 1, col));
    row = Math.max(table.columnHeaderLevelCount, Math.min(table.rowCount - 1, row));
    table.selectCell(col, row);
  }
  handleKeyDown(event) {
    const table = this.table;
    if (!table || !table.editorManager || event.isComposing) return;
    const manager = table.editorManager;
    const key = (event.key || "").toLowerCase();
    if (manager.editingEditor) {
      if (!(key in KEY_MOVES)) return;
      // Shift+Enter adds a new line in text areas
      if (key === "enter" && event.shiftKey && manager.editingEditor instanceof TextAreaEditor) return;
      // arrows validate only when editing was started by typing (otherwise they move the caret)
      if (key.indexOf("arrow") === 0 && manager.beginTriggerEditCellMode !== "keydown") return;
      const { col, row } = manager.editCell;
      manager.completeEdit();
      table.getElement().focus();
      if (!event.ctrlKey && !event.metaKey && !event.altKey) {
        let [dc, dr] = KEY_MOVES[key];
        // Shift+Enter / Shift+Tab move backwards, like in a spreadsheet
        if (event.shiftKey && (key === "enter" || key === "tab")) {
          dc = -dc;
          dr = -dr;
        }
        this.moveTo(col + dc, row + dr);
      }
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    if ((key === "delete" || key === "backspace") && this.tableHasFocus()) {
      const cells = table.getSelectedCellInfos();
      if (!cells || cells.length < 1) return;
      // only editable cells are cleared, values go through CHANGE_CELL_VALUE (sent as one edit)
      cells.forEach((cellsRow) => {
        cellsRow.forEach((cell) => table.changeCellValue(cell.col, cell.row, "", true));
      });
      event.stopPropagation();
      event.preventDefault();
    }
  }
}

// Convert and validate a value changed without editor (paste, fill handle)
function checkValue(value, old, record, type, editor) {
  const converted = convertValue(value, type || "character");
  if (isInvalid(converted)) return { valid: false };
  const values = editor.editorConfig && Array.isArray(editor.editorConfig.values) ? editor.editorConfig.values : null;
  let result = converted;
  if (values && converted !== null) {
    const text = String(converted).toLowerCase();
    const match = values.find((v) => String(v).toLowerCase() === text);
    if (match === undefined) return { valid: false };
    // use the value as written in the list (e.g. factor level)
    if (typeof converted === "string") result = String(match);
  }
  if (typeof editor.vtablerValidate === "function") {
    try {
      if (editor.vtablerValidate(result, old, record) === false) return { valid: false };
    } catch (e) {
      return { valid: false };
    }
  }
  return { valid: true, value: result };
}

// Normalized copy of the last selected range
function lastRange(table) {
  const ranges = (table.stateManager && table.stateManager.select && table.stateManager.select.ranges) || [];
  if (ranges.length < 1) return null;
  const r = ranges[ranges.length - 1];
  return {
    startCol: Math.min(r.start.col, r.end.col),
    endCol: Math.max(r.start.col, r.end.col),
    startRow: Math.min(r.start.row, r.end.row),
    endRow: Math.max(r.start.row, r.end.row)
  };
}

// Fill handle: repeat values of the source range in the extended range
function fillRange(table, src, dst) {
  if (!src || !dst) return;
  const h = src.endRow - src.startRow + 1;
  const w = src.endCol - src.startCol + 1;
  const value = (col, row) => {
    const c = src.startCol + ((((col - src.startCol) % w) + w) % w);
    const r = src.startRow + ((((row - src.startRow) % h) + h) % h);
    return table.getCellOriginValue(c, r);
  };
  const blocks = [];
  if (dst.endRow > src.endRow) blocks.push({ startCol: src.startCol, endCol: src.endCol, startRow: src.endRow + 1, endRow: dst.endRow });
  if (dst.startRow < src.startRow) blocks.push({ startCol: src.startCol, endCol: src.endCol, startRow: dst.startRow, endRow: src.startRow - 1 });
  if (dst.endCol > src.endCol) blocks.push({ startCol: src.endCol + 1, endCol: dst.endCol, startRow: src.startRow, endRow: src.endRow });
  if (dst.startCol < src.startCol) blocks.push({ startCol: dst.startCol, endCol: src.startCol - 1, startRow: src.startRow, endRow: src.endRow });
  blocks.forEach((b) => {
    const values = [];
    for (let row = b.startRow; row <= b.endRow; row++) {
      const line = [];
      for (let col = b.startCol; col <= b.endCol; col++) line.push(value(col, row));
      values.push(line);
    }
    // only editable cells are changed, values go through CHANGE_CELL_VALUE (conversion, validation, Shiny)
    table.changeCellValues(b.startCol, b.startRow, values, true);
  });
}

class DateEditor extends typed(DateInputEditor) {
  get keepsValue() {
    return true;
  }
}

class SelectEditor extends typed(ListEditor) {
  get keepsValue() {
    return true;
  }
  // A missing value, or a value not in the list, gets its own option:
  // otherwise the browser selects the first one, and it would replace the value
  createElement(value) {
    super.createElement(value);
    const text = value === null || value === undefined ? "" : String(value);
    const options = Array.from(this.element.options);
    if (!options.some((option) => option.value === text)) {
      const option = document.createElement("option");
      option.value = text;
      option.textContent = text;
      this.element.insertBefore(option, this.element.firstChild);
    }
    this.element.value = text;
  }
}

const EDITOR_CLASSES = {
  input: typed(InputEditor),
  textarea: typed(TextAreaEditor),
  date: DateEditor,
  list: SelectEditor
};

function createEditor(spec, type) {
  const EditorClass = EDITOR_CLASSES[spec.vtabler_editor] || EDITOR_CLASSES.input;
  const config = spec.vtabler_editor === "list" ? { values: [].concat(spec.values || []) } : undefined;
  const validate = typeof spec.validate === "string" ? evalFunction(spec.validate) : undefined;
  if (spec.vtabler_editor === "date") type = "date";
  return new EditorClass(config, type, validate);
}

// Replace editors specifications from R by editors instances
function prepareEditors(columns, fieldTypes) {
  flattenColumns(columns).forEach((col) => {
    const spec = col.editor;
    if (spec && typeof spec === "object" && spec.vtabler_editor !== undefined) {
      col.editor = createEditor(spec, (fieldTypes || {})[col.field] || "character");
    }
  });
  return columns;
}

// Filters from vtable_filter() (x.filterRules) combined with column filters
function hasFilters(x) {
  return (x.filterRules && x.filterRules.length > 0) || makePredicate(x.columnFilterStates) !== null;
}

function applyFilters(table, x) {
  const rules = (x.filterRules || []).slice();
  const predicate = makePredicate(x.columnFilterStates);
  if (predicate) rules.push({ filterFunc: predicate });
  table.updateFilterRules(rules);
  if (x.filterSpecs) {
    const columns = table.options.columns;
    if (setHeaderIcons(columns, x.filterSpecs, x.columnFilterStates || {})) table.updateColumns(columns);
  }
}

function getSelectedIds(table, x) {
  if (typeof x.selectionField !== "string") return [];
  const sel = getSelection(table, x);
  return sel === null ? [] : [].concat(sel);
}

// Records are kept in the order of data in R: after adding or deleting rows,
// row ids are renumbered so that they stay equal to row indices in R,
// then records are set again, with filters and selection
function rebuildRecords(table, x, selected) {
  x.records.forEach((record, i) => {
    record[x.rowidField] = i + 1;
  });
  if (x.shadow) x.shadow = buildShadow(x.records, x.rowidField);
  resetHistory(x);
  table.setRecords(x.records);
  if (hasFilters(x)) applyFilters(table, x);
  if (typeof x.selectionField === "string" && selected && selected.length > 0) {
    setSelection(table, x, selected);
  }
}


// Insert records at position (row index in R data, default: at the end)
function insertRecords(table, x, newRecords, position) {
  const n = x.records.length;
  position = typeof position === "number" ? position : n + 1;
  position = Math.min(Math.max(position, 1), n + 1);
  const k = newRecords.length;
  // row ids of selected rows after insertion
  const selected = getSelectedIds(table, x).map((id) => (id >= position ? id + k : id));
  x.records.splice(position - 1, 0, ...newRecords);
  rebuildRecords(table, x, selected);
  return position;
}

function deleteRecords(table, x, rows) {
  rows = rows.filter((id) => id >= 1 && id <= x.records.length);
  if (rows.length < 1) return [];
  const removed = new Set(rows);
  // new row ids: rows are shifted by the number of rows deleted before them
  const newIds = new Map();
  x.records.forEach((record) => {
    const id = record[x.rowidField];
    if (!removed.has(id)) newIds.set(id, newIds.size + 1);
  });
  const selected = getSelectedIds(table, x).filter((id) => newIds.has(id)).map((id) => newIds.get(id));
  x.records = x.records.filter((record) => !removed.has(record[x.rowidField]));
  rebuildRecords(table, x, selected);
  return Array.from(removed).sort((a, b) => a - b);
}

// ---- Undo / redo ----
// History of edits by row id and field: not affected by sorting or filtering.
// Cleared when rows are added or deleted, or when data is updated.

const MAX_HISTORY = 100;

function resetHistory(x) {
  x.undoStack = [];
  x.redoStack = [];
}

function pushHistory(x, batch) {
  if (!x.undo || batch.length < 1) return;
  x.undoStack.push(batch);
  if (x.undoStack.length > MAX_HISTORY) x.undoStack.shift();
  x.redoStack = [];
}

function isEditing(table) {
  const manager = table.editorManager;
  return !!(manager && manager.editingEditor);
}

// ---- Export ----

// Texts starting with these characters are run as formulas by spreadsheets, unless
// they are numbers: with a quote before, they are displayed as text
function escapeFormula(value) {
  if (typeof value !== "string" || !/^[=+\-@\t\r]/.test(value)) return value;
  return value.trim() !== "" && !isNaN(Number(value)) ? value : "'" + value;
}

function csvEscape(value, sep) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) value = value.map((v) => (v && typeof v === "object" ? v.y : v)).join(" ");
  else if (typeof value === "object") value = JSON.stringify(value);
  const text = String(value);
  if (text.indexOf(sep) >= 0 || /["\r\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
  return text;
}

function downloadBlob(content, type, filename) {
  const blob = new Blob([content], { type: type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}

// Data as displayed (sorted and filtered): titles, groups of grouped headers, and rows
// with values from data or as formatted in the table
function tableData(table, x, formatted) {
  const groups = [];
  const columns = [];
  (table.options.columns || []).forEach((col) => {
    if (Array.isArray(col.columns)) {
      flattenColumns(col.columns).forEach((leaf) => {
        columns.push(leaf);
        groups.push(typeof col.title === "string" ? col.title : "");
      });
    } else {
      columns.push(col);
      groups.push(null);
    }
  });
  const keep = columns.map((col) => col.field !== x.selectionField);
  const allFields = columns.map((col) => col.field);
  const cols = columns.filter((col, i) => keep[i]);
  const rows = [];
  const firstCol = cols.length > 0 ? allFields.indexOf(cols[0].field) : 0;
  forEachBodyRow(table, Math.max(firstCol, 0), (row, record) => {
    rows.push(cols.map((col) => (formatted ? table.getCellValue(allFields.indexOf(col.field), row) : record[col.field])));
  });
  return {
    fields: cols.map((col) => col.field),
    titles: cols.map((col) => (typeof col.title === "string" ? col.title : col.field)),
    groups: groups.filter((g, i) => keep[i]),
    rows: rows
  };
}

function tableToCsv(table, x, options) {
  const sep = options.sep || ",";
  const data = tableData(table, x, options.formatted);
  const cell = (v) => csvEscape(options.escapeFormulas ? escapeFormula(v) : v, sep);
  const lines = [data.titles.map(cell).join(sep)];
  data.rows.forEach((row) => lines.push(row.map(cell).join(sep)));
  return lines.join("\r\n");
}

function cellToExcel(value, type, formatted) {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.map((v) => (v && typeof v === "object" ? v.y : v)).join(" ");
  if (typeof value === "object") return JSON.stringify(value);
  if (!formatted && typeof value === "string" && (type === "date" || type === "datetime")) {
    const date = new Date(type === "date" ? value + "T00:00:00Z" : value);
    if (!isNaN(date.getTime())) return date;
  }
  return value;
}

function tableToExcel(table, x, options) {
  const ExcelJS = window.vtablerExcel.ExcelJS;
  const data = tableData(table, x, options.formatted);
  const types = data.fields.map((f) => (x.fieldTypes || {})[f]);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(options.sheet || "Sheet1");
  let headerRows = 1;
  if (data.groups.some((g) => g !== null)) {
    headerRows = 2;
    sheet.addRow(data.groups.map((g, i) => (g === null ? data.titles[i] : g)));
    sheet.addRow(data.titles);
    // merge cells of groups, and of columns not in a group
    let i = 0;
    while (i < data.groups.length) {
      if (data.groups[i] === null) {
        sheet.mergeCells(1, i + 1, 2, i + 1);
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < data.groups.length && data.groups[j + 1] === data.groups[i]) j++;
      if (j > i) sheet.mergeCells(1, i + 1, 1, j + 1);
      i = j + 1;
    }
  } else {
    sheet.addRow(data.titles);
  }
  for (let r = 1; r <= headerRows; r++) {
    sheet.getRow(r).font = { bold: true };
    sheet.getRow(r).alignment = { vertical: "middle", horizontal: "center" };
  }
  data.rows.forEach((row) => sheet.addRow(row.map((v, i) => cellToExcel(v, types[i], options.formatted))));
  sheet.columns.forEach((column, i) => {
    if (types[i] === "date" && !options.formatted) column.numFmt = "yyyy-mm-dd";
    if (types[i] === "datetime" && !options.formatted) column.numFmt = "yyyy-mm-dd hh:mm:ss";
    const lengths = [String(data.titles[i]).length].concat(
      data.rows.slice(0, 200).map((row) => (row[i] === null || row[i] === undefined ? 0 : String(row[i]).length))
    );
    column.width = Math.min(Math.max(...lengths, 6) + 2, 50);
  });
  sheet.views = [{ state: "frozen", ySplit: headerRows }];
  return workbook.xlsx.writeBuffer();
}

function exportTable(table, x, options) {
  options = options || {};
  const format = options.format || "csv";
  if (format === "csv") {
    const filename = options.filename || "table.csv";
    // BOM so that Excel reads UTF-8 correctly
    downloadBlob("﻿" + tableToCsv(table, x, options), "text/csv;charset=utf-8", filename);
  } else if (format === "xlsx") {
    if (!window.vtablerExcel) {
      console.warn("vtabler: Excel export requires `vtable(export_excel = TRUE)`.");
      return;
    }
    const filename = options.filename || "table.xlsx";
    tableToExcel(table, x, options).then(
      (buffer) => downloadBlob(buffer, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", filename),
      (error) => console.error("vtabler: Excel export failed:", error)
    );
  }
}

// ---- Context menu ----

const MENU_KEYS = {
  copy: "copy",
  cut: "cut",
  paste: "paste",
  insert_row_above: "vtabler_insert_row_above",
  insert_row_below: "vtabler_insert_row_below",
  delete_row: "vtabler_delete_row",
  undo: "vtabler_undo",
  redo: "vtabler_redo",
  export_csv: "vtabler_export_csv",
  export_excel: "vtabler_export_excel"
};
const HEADER_MENU_KEYS = ["copy", "undo", "redo", "export_csv", "export_excel"];

function menuItems(spec, header) {
  const items = [];
  (spec.items || []).forEach((item) => {
    if (item === "---" || item.key === "---") {
      if (items.length > 0 && items[items.length - 1] !== "---") items.push("---");
      return;
    }
    if (header && HEADER_MENU_KEYS.indexOf(item.key) < 0) return;
    const menuKey = item.custom ? "vtabler_custom_" + item.key : MENU_KEYS[item.key];
    if (menuKey) items.push({ text: item.label, menuKey: menuKey });
  });
  while (items.length > 0 && items[items.length - 1] === "---") items.pop();
  return items;
}

// Editable cells or checkbox columns (other than the selection column)
function needsShadow(columns, selectionField) {
  return flattenColumns(columns).some((col) => {
    return (col.editor !== undefined && col.editor !== null) ||
      (col.cellType === "checkbox" && col.field !== selectionField);
  });
}

// Copy of values by row id, to report previous values of edited cells
// (VTable's rawValue can be wrong when the table is filtered)
function buildShadow(records, rowidField) {
  const shadow = new Map();
  (records || []).forEach((record) => {
    if (record && record[rowidField] !== undefined) {
      shadow.set(record[rowidField], Object.assign({}, record));
    }
  });
  return shadow;
}

// Checkboxes keep a state of their own once displayed: update it when values are changed
// without a click. changes: array of {row (row id), field, value}
function syncCheckboxes(table, x, changes) {
  const fields = new Set(
    flattenColumns(table.options.columns)
      .filter((col) => col.cellType === "checkbox" && col.field !== x.selectionField)
      .map((col) => col.field)
  );
  changes = changes.filter((change) => fields.has(change.field));
  if (changes.length < 1) return;
  const rows = new Map();
  forEachBodyRow(table, 0, (row, record) => rows.set(record[x.rowidField], row));
  changes.forEach((change) => {
    // rows removed by a filter are not displayed
    if (!rows.has(change.row)) return;
    const index = table.getRecordIndexByCell(0, rows.get(change.row));
    table.setCellCheckboxStateByRecordIndex(index, change.field, change.value === true);
  });
  table.renderWithRecreateCells();
}

const proxyMethods = {
  update_data: function(table, x, args) {
    const records = prepareRecords(toRecords(args.records), table.options.columns);
    x.records = records;
    x.filterRules = null;
    if (x.shadow) x.shadow = buildShadow(records, x.rowidField);
    resetHistory(x);
    table.setRecords(records);
    if (hasFilters(x)) applyFilters(table, x);
  },
  add_rows: function(table, x, args) {
    insertRecords(table, x, prepareRecords(toRecords(args.records), table.options.columns), args.position);
  },
  delete_rows: function(table, x, args) {
    deleteRecords(table, x, [].concat(args.rows || []));
  },
  undo: function(table, x, args, widget) {
    widget.applyHistory("undo");
  },
  redo: function(table, x, args, widget) {
    widget.applyHistory("redo");
  },
  export: function(table, x, args) {
    exportTable(table, x, args);
  },
  sort: function(table, x, args) {
    table.updateSortState(args.sortState || null);
  },
  filter: function(table, x, args) {
    const rules = (args.filterRules || []).map((rule) => {
      if (rule.filterFunc !== undefined) {
        return { filterFunc: evalFunction(rule.filterFunc) };
      }
      return rule;
    });
    x.filterRules = rules;
    applyFilters(table, x);
  },
  clear_column_filters: function(table, x) {
    x.columnFilterStates = {};
    applyFilters(table, x);
  },
  select: function(table, x, args) {
    if (typeof x.selectionField !== "string") {
      console.warn("vtabler: vtable_select() requires a table created with `selection`.");
      return;
    }
    setSelection(table, x, [].concat(args.rows || []));
  },
  clear_selection: function(table, x, args) {
    if (typeof x.selectionField !== "string") return;
    clearSelection(table, x);
  },
  update_theme: function(table, x, args, widget) {
    widget.setTheme(args.theme, true);
  },
  update_cells: function(table, x, args) {
    const rows = [].concat(args.rows || []);
    const fields = [].concat(args.field || []);
    const values = [].concat(args.values || []);
    rows.forEach((rowid, i) => {
      const value = values[i] === undefined ? null : values[i];
      // records keep their original order in the data source: index = rowid - 1
      table.changeCellValueBySource(rowid - 1, fields[i], value, false);
      if (x.shadow && x.shadow.has(rowid)) x.shadow.get(rowid)[fields[i]] = value;
    });
    syncCheckboxes(table, x, rows.map((rowid, i) => ({ row: rowid, field: fields[i], value: values[i] })));
  }
};

if (HTMLWidgets.shinyMode) {
  Shiny.addCustomMessageHandler("vtabler-proxy", function(message) {
    const el = document.getElementById(message.id);
    const widget = el ? HTMLWidgets.find("#" + CSS.escape(message.id)) : null;
    if (!widget || typeof widget.callProxy !== "function") {
      console.warn("vtabler: no table found with id '" + message.id + "'.");
      return;
    }
    widget.callProxy(message.method, message.args || {});
  });
}

HTMLWidgets.widget({

  name: "vtable",

  type: "output",

  factory: function(el, width, height) {

    let vtable;
    let config = {};
    let themeSpec;
    let observer = null;
    let filterPopup = null;
    // ids of event listeners, removed before the table is rendered again
    let listeners = [];
    let renders = 0;

    // With a Bootstrap theme, update the table when page theme changes (e.g. dark mode)
    const observeBootstrap = (enable) => {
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
          if (!vtable) return;
          const resolved = resolveTheme(themeSpec, el);
          if (resolved.theme !== undefined) vtable.updateTheme(resolved.theme);
        });
      });
      const opts = { attributes: true, attributeFilter: ["data-bs-theme", "class", "style"] };
      observer.observe(document.documentElement, opts);
      if (document.body) observer.observe(document.body, opts);
    };

    const sendInput = (name, value) => {
      if (HTMLWidgets.shinyMode) {
        Shiny.setInputValue(el.id + "_" + name, value, { priority: "event" });
      }
    };

    const resetInput = (name) => {
      if (HTMLWidgets.shinyMode) Shiny.setInputValue(el.id + "_" + name, null);
    };

    // Undo / redo with keyboard (Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z), when not editing a cell
    let applyHistory = () => false;
    el.addEventListener(
      "keydown",
      (e) => {
        if (!vtable || !config.undo || isEditing(vtable)) return;
        if (e.target && e.target.closest && e.target.closest(".vtabler-filter-popup")) return;
        if (!(e.ctrlKey || e.metaKey)) return;
        const key = (e.key || "").toLowerCase();
        if (key === "z" && !e.shiftKey) applyHistory("undo");
        else if (key === "y" || (key === "z" && e.shiftKey)) applyHistory("redo");
        else return;
        e.preventDefault();
        e.stopPropagation();
      },
      true
    );
    const sendSelection = () => {
      if (vtable && typeof config.selectionField === "string") {
        sendInput("selection", getSelection(vtable, config));
      }
    };

    return {

      renderValue: function(x) {

        // When rendered again (e.g. by Shiny), the instance is kept and updated with
        // updateOption(): VTable does not free memory of a released instance
        observeBootstrap(false);
        if (filterPopup) {
          filterPopup.close();
          filterPopup = null;
        }
        if (vtable) {
          listeners.forEach((id) => vtable.off(id));
        }
        listeners = [];
        renders++;

        const options = Object.assign({}, x.specs);
        options.columns = prepareEditors(prepareColumns(options.columns || []), x.fieldTypes);
        options.records = prepareRecords(toRecords(options.records), options.columns);
        themeSpec = options.theme;
        const resolved = resolveTheme(themeSpec, el);
        if (resolved.theme !== undefined) {
          options.theme = resolved.theme;
        } else if (vtable) {
          options.theme = VTable.themes.DEFAULT;
        } else {
          delete options.theme;
        }
        observeBootstrap(resolved.bootstrap);

        config = {
          selectionField: x.selectionField,
          rowidField: x.rowidField,
          selectionType: null,
          undo: x.undo === true
        };
        resetHistory(config);

        // Context menu, items handled by vtabler (except copy/cut/paste)
        let menuHandlers = {};
        if (x.contextMenu) {
          const callbacks = {};
          const handle = (key) => (args, tbl) => {
            if (typeof menuHandlers[key] === "function") menuHandlers[key](args, tbl);
          };
          Object.keys(MENU_KEYS).forEach((key) => {
            if (["copy", "cut", "paste"].indexOf(key) < 0) callbacks[MENU_KEYS[key]] = handle(key);
          });
          (x.contextMenu.items || []).forEach((item) => {
            if (item.custom) callbacks["vtabler_custom_" + item.key] = handle("custom:" + item.key);
          });
          options.plugins = (options.plugins || []).concat([
            new ContextMenuPlugin({
              // a new id at each render, so that updateOption() replaces the plugin
              id: "vtabler-context-menu-" + renders,
              bodyCellMenuItems: menuItems(x.contextMenu, false),
              headerCellMenuItems: menuItems(x.contextMenu, true),
              cornerSeriesNumberMenuItems: [],
              columnSeriesNumberMenuItems: [],
              rowSeriesNumberMenuItems: [],
              canvasMenuItems: [],
              contextMenuWorkOnlyCell: true,
              // default max height (300px) hides items of the default menu
              customMenuAttributions: { style: { menuContainer: { maxHeight: "80vh" } } },
              menuClickCallback: callbacks
            })
          ]);
        }
        let excelKeyboard = null;
        if (x.excelKeyboard) {
          // a new id at each render, so that updateOption() replaces (and releases) the plugin
          excelKeyboard = new ExcelKeyboardPlugin({
            id: "vtabler-excel-keyboard-" + renders,
            deleteWorkOnEditableCell: true
          });
          options.plugins = (options.plugins || []).concat([excelKeyboard]);
        }
        if (typeof x.selectionField === "string") {
          const selCol = (options.columns || []).find((col) => col.field === x.selectionField);
          config.selectionType = selCol ? selCol.cellType : null;
          config.fastSelection = config.selectionType === "checkbox" && !options.groupBy &&
            options.enableCheckboxCascade !== true && options.enableHeaderCheckboxCascade !== true;
          if (config.fastSelection) {
            if (selCol.headerType === "checkbox" && selCol.checked === undefined) selCol.checked = false;
            options.enableCheckboxCascade = false;
            options.enableHeaderCheckboxCascade = false;
          }
        }

        // Column filters: icons in headers
        config.filterSpecs = null;
        config.columnFilterStates = {};
        if (x.columnFilters) {
          config.filterSpecs = filterSpecs(options.columns);
          setHeaderIcons(options.columns, config.filterSpecs, {});
          filterPopup = new FilterPopup(el, x.filterLabels);
        }

        config.records = options.records;
        config.filterRules = null;
        config.fieldTypes = x.fieldTypes || null;
        // copy of values only needed to report previous values of edited cells
        config.shadow = needsShadow(options.columns, config.selectionField) ?
          buildShadow(options.records, config.rowidField) : null;
        if (vtable) {
          vtable.updateOption(options);
        } else {
          vtable = new VTable.ListTable(el, options);
        }
        const table = vtable;
        const EVENT_TYPE = VTable.ListTable.EVENT_TYPE;
        const listen = (type, callback) => {
          listeners.push(table.on(type, callback));
        };
        // the plugin gets the table on INITIALIZED, not emitted again by updateOption()
        if (excelKeyboard) excelKeyboard.table = table;


        // Selection
        if (typeof config.selectionField === "string") {
          listen(EVENT_TYPE.CHECKBOX_STATE_CHANGE, (args) => {
            if (args.field !== config.selectionField) return;
            if (fastSelection(config)) {
              if (args.row < table.columnHeaderLevelCount) {
                // "select all": all records, including those not displayed
                setCheckedRecords(table, config, args.checked === true, null);
                table.scenegraph.updateCheckboxCellState(args.col, args.row, args.checked === true);
              } else {
                updateHeaderSelection(table, config);
              }
            }
            sendSelection();
          });
          listen(EVENT_TYPE.RADIO_STATE_CHANGE, (args) => {
            if (args.field === config.selectionField) sendSelection();
          });
        }

        // Edits, sent by batch (e.g. several cells changed at once)
        let edits = [];
        let editsTimer = null;
        const flushEdits = () => {
          editsTimer = null;
          if (edits.length < 1) return;
          pushHistory(config, edits.slice());
          sendInput("edit", {
            row: edits.map((e) => e.row),
            field: edits.map((e) => e.field),
            value: edits.map((e) => e.value),
            old: edits.map((e) => e.old)
          });
          edits = [];
        };
        const pushEdit = (rowid, field, value, old) => {
          edits.push({ row: rowid, field: field, value: value, old: old });
          if (editsTimer === null) editsTimer = setTimeout(flushEdits, 0);
        };
        const editorsByField = {};
        flattenColumns(table.options.columns).forEach((col) => {
          if (col.editor && typeof col.editor === "object") editorsByField[col.field] = col.editor;
        });
        listen(EVENT_TYPE.CHANGE_CELL_VALUE, (args) => {
          const record = table.getRecordByCell(args.col, args.row);
          if (!record || record[config.rowidField] === undefined) return;
          const field = args.field !== undefined ? args.field : table.getHeaderField(args.col, args.row);
          const rowid = record[config.rowidField];
          let value = args.changedValue === undefined ? null : args.changedValue;
          let old = args.rawValue === undefined ? null : args.rawValue;
          const prev = config.shadow && config.shadow.has(rowid) ? config.shadow.get(rowid) : null;
          if (prev) old = prev[field] === undefined ? null : prev[field];
          // values changed without editor (paste, fill handle) are converted and validated too
          const editor = editorsByField[field];
          if (editor && config.fieldTypes) {
            const checked = checkValue(value, old, record, config.fieldTypes[field], editor);
            if (!checked.valid) {
              table.changeCellValueBySource(rowid - 1, field, old, false);
              return;
            }
            if (checked.value !== value) {
              value = checked.value;
              table.changeCellValueBySource(rowid - 1, field, value, false);
            }
          }
          if (prev) prev[field] = value;
          pushEdit(rowid, field, value, old);
        });
        // fill handle
        let fillSource = null;
        listen(EVENT_TYPE.MOUSEDOWN_FILL_HANDLE, () => {
          fillSource = lastRange(table);
        });
        listen(EVENT_TYPE.DRAG_FILL_HANDLE_END, () => {
          fillRange(table, fillSource, lastRange(table));
          fillSource = null;
        });

        // checkbox columns (vcol_checkbox()): clicks change values
        listen(EVENT_TYPE.CHECKBOX_STATE_CHANGE, (args) => {
          if (args.field === config.selectionField) return;
          const record = table.getRecordByCell(args.col, args.row);
          if (!record || record[config.rowidField] === undefined) return;
          const rowid = record[config.rowidField];
          const value = args.checked === true;
          const prev = config.shadow && config.shadow.has(rowid) ? config.shadow.get(rowid) : null;
          const old = prev ? (prev[args.field] === undefined ? null : prev[args.field]) : record[args.field];
          if (old === value) return;
          record[args.field] = value;
          if (prev) prev[args.field] = value;
          pushEdit(rowid, args.field, value, old);
        });

        // Click on body cells
        listen(EVENT_TYPE.CLICK_CELL, (args) => {
          if (args.row < table.columnHeaderLevelCount) return;
          if (args.field === config.selectionField) return;
          const record = table.getRecordByCell(args.col, args.row);
          if (!record || record.vtableMerge) return;
          sendInput("click", {
            row: record[config.rowidField],
            field: args.field,
            value: record[args.field]
          });
        });

        // Undo / redo: apply previous (or next) values by row id, send them as edits
        applyHistory = (direction) => {
          const from = direction === "undo" ? config.undoStack : config.redoStack;
          const to = direction === "undo" ? config.redoStack : config.undoStack;
          if (!from || from.length < 1) return false;
          flushEdits();
          const batch = from.pop();
          const changes = (direction === "undo" ? batch.slice().reverse() : batch).map((e) => ({
            row: e.row,
            field: e.field,
            value: direction === "undo" ? e.old : e.value,
            old: direction === "undo" ? e.value : e.old
          }));
          changes.forEach((c) => {
            table.changeCellValueBySource(c.row - 1, c.field, c.value, false);
            const prev = config.shadow && config.shadow.get(c.row);
            if (prev) prev[c.field] = c.value;
          });
          syncCheckboxes(table, config, changes);
          table.renderWithRecreateCells();
          to.push(batch);
          sendInput("edit", {
            row: changes.map((c) => c.row),
            field: changes.map((c) => c.field),
            value: changes.map((c) => c.value),
            old: changes.map((c) => c.old)
          });
          return true;
        };

        // Context menu actions
        const rowsFromMenu = (args) => {
          // selected rows if the clicked cell is selected, otherwise the clicked row
          const clicked = table.getRecordByCell(args.colIndex, args.rowIndex);
          if (!clicked || clicked[config.rowidField] === undefined) return [];
          const ids = new Set();
          const ranges = table.getSelectedCellRanges ? table.getSelectedCellRanges() : [];
          let inSelection = false;
          ranges.forEach((r) => {
            const r0 = Math.min(r.start.row, r.end.row), r1 = Math.max(r.start.row, r.end.row);
            const c0 = Math.min(r.start.col, r.end.col), c1 = Math.max(r.start.col, r.end.col);
            if (args.rowIndex >= r0 && args.rowIndex <= r1 && args.colIndex >= c0 && args.colIndex <= c1) inSelection = true;
          });
          if (inSelection) {
            ranges.forEach((r) => {
              const r0 = Math.min(r.start.row, r.end.row), r1 = Math.max(r.start.row, r.end.row);
              for (let row = Math.max(r0, table.columnHeaderLevelCount); row <= r1; row++) {
                const rec = table.getRecordByCell(args.colIndex, row);
                if (rec && rec[config.rowidField] !== undefined) ids.add(rec[config.rowidField]);
              }
            });
          }
          ids.add(clicked[config.rowidField]);
          return Array.from(ids).sort((a, b) => a - b);
        };
        const emptyRecord = () => {
          const rec = {};
          flattenColumns(table.options.columns).forEach((col) => {
            if (col.field !== config.selectionField) rec[col.field] = null;
          });
          return rec;
        };
        const insertFromMenu = (args, below) => {
          const rows = rowsFromMenu(args);
          if (rows.length < 1) return;
          flushEdits();
          const position = below ? Math.max(...rows) + 1 : Math.min(...rows);
          insertRecords(table, config, prepareRecords([emptyRecord()], table.options.columns), position);
          sendInput("rows", { action: "add", position: position, n: 1 });
          sendSelection();
        };
        menuHandlers = {
          insert_row_above: (args) => insertFromMenu(args, false),
          insert_row_below: (args) => insertFromMenu(args, true),
          delete_row: (args) => {
            const rows = rowsFromMenu(args);
            if (rows.length < 1) return;
            flushEdits();
            const deleted = deleteRecords(table, config, rows);
            if (deleted.length > 0) {
              sendInput("rows", { action: "delete", rows: deleted });
              sendSelection();
            }
          },
          undo: () => applyHistory("undo"),
          redo: () => applyHistory("redo"),
          export_csv: () => exportTable(table, config, Object.assign({ format: "csv" }, x.export || {})),
          export_excel: () => exportTable(table, config, Object.assign({}, x.export || {}, { format: "xlsx" }))
        };
        (x.contextMenu ? x.contextMenu.items || [] : []).forEach((item) => {
          if (!item.custom) return;
          menuHandlers["custom:" + item.key] = (args) => {
            const record = table.getRecordByCell(args.colIndex, args.rowIndex);
            const field = table.getHeaderField(args.colIndex, args.rowIndex);
            sendInput("context_menu", {
              key: item.key,
              row: record && record[config.rowidField] !== undefined ? record[config.rowidField] : null,
              field: field === undefined ? null : field,
              value: record && field !== undefined && record[field] !== undefined ? record[field] : null
            });
          };
        });

        // Column filters
        if (filterPopup) {
          const onFilterChange = (field, state) => {
            if (state === null) delete config.columnFilterStates[field];
            else config.columnFilterStates[field] = state;
            applyFilters(table, config);
            sendInput("filters", activeFilters(config.columnFilterStates));
            sendSelection();
          };
          listen(EVENT_TYPE.ICON_CLICK, (args) => {
            if (!isFilterIcon(args.name)) return;
            const field = table.getHeaderField(args.col, args.row);
            const spec = config.filterSpecs[field];
            if (!spec) return;
            if (filterPopup.isOpen(field) || filterPopup.recentlyClosed(field)) {
              filterPopup.close();
              return;
            }
            filterPopup.open(
              config.records,
              field,
              spec,
              config.columnFilterStates[field],
              () => table.getCellRelativeRect(args.col, args.row),
              onFilterChange
            );
          });
        }

        // Sort
        listen(EVENT_TYPE.AFTER_SORT, () => {
          sendInput("sort", getSortState(table));
        });
        sendInput("sort", getSortState(table));

        // A table rendered again has no selection nor column filters: reset inputs.
        // Without "event" priority, so that Shiny ignores values that did not change
        // (otherwise a table rendered from its own inputs would be rendered in a loop)
        if (typeof config.selectionField === "string" || renders > 1) resetInput("selection");
        if (x.columnFilters || renders > 1) resetInput("filters");
      },

      resize: function(width, height) {
        if (vtable) {
          vtable.resize();
        }
      },

      getWidget: function() {
        return vtable;
      },

      setTheme: function(spec, update) {
        themeSpec = spec;
        const resolved = resolveTheme(themeSpec, el);
        observeBootstrap(resolved.bootstrap);
        if (update && vtable) {
          vtable.updateTheme(resolved.theme !== undefined ? resolved.theme : VTable.themes.DEFAULT);
        }
      },

      applyHistory: function(direction) {
        return applyHistory(direction);
      },

      callProxy: function(method, args) {
        if (!vtable) return;
        const fun = proxyMethods[method];
        if (typeof fun !== "function") {
          console.warn("vtabler: unknown proxy method '" + method + "'.");
          return;
        }
        fun(vtable, config, args, this);
        if (method === "update_theme" || method === "export" || method === "undo" || method === "redo") return;
        if (method === "clear_column_filters") {
          if (filterPopup) filterPopup.close();
          sendInput("filters", null);
        }
        if (method === "sort") {
          sendInput("sort", getSortState(vtable));
        } else {
          // data, filter and selection updates can change selected rows
          sendSelection();
        }
      }

    };
  }
});
