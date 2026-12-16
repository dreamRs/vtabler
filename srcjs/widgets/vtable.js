import "widgets";
import * as VTable from "@visactor/vtable";
import { InputEditor, DateInputEditor, ListEditor, TextAreaEditor } from "@visactor/vtable-editors";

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

// Records from Shiny messages come column-wise
function toRecords(data) {
  if (Array.isArray(data)) return data;
  return HTMLWidgets.dataframeToD3(data);
}

// Columns at the lowest level (inside grouped headers)
function flattenColumns(columns) {
  const res = [];
  (columns || []).forEach((col) => {
    if (Array.isArray(col.columns)) {
      res.push(...flattenColumns(col.columns));
    } else {
      res.push(col);
    }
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

function prepareColumns(columns) {
  flattenColumns(columns).forEach((col) => {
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
      const value = context.value;
      const text = value === null || value === undefined ? "" : (typeof value === "boolean" ? String(value).toUpperCase() : value);
      super.onStart(Object.assign({}, context, { value: text }));
    }
    getValue() {
      return convertValue(super.getValue(), this.vtablerType);
    }
    validateValue(newValue, oldValue, position, table) {
      let valid = !isInvalid(newValue);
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

const EDITOR_CLASSES = {
  input: typed(InputEditor),
  textarea: typed(TextAreaEditor),
  date: typed(DateInputEditor),
  list: typed(ListEditor)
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
  table.setRecords(x.records);
  if (x.filterRules && x.filterRules.length > 0) table.updateFilterRules(x.filterRules);
  if (typeof x.selectionField === "string" && selected && selected.length > 0) {
    setSelection(table, x, selected);
  }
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

const proxyMethods = {
  update_data: function(table, x, args) {
    const records = prepareRecords(toRecords(args.records), table.options.columns);
    x.records = records;
    x.filterRules = null;
    x.shadow = buildShadow(records, x.rowidField);
    table.setRecords(records);
  },
  add_rows: function(table, x, args) {
    const newRecords = prepareRecords(toRecords(args.records), table.options.columns);
    const n = x.records.length;
    let position = typeof args.position === "number" ? args.position : n + 1;
    position = Math.min(Math.max(position, 1), n + 1);
    const k = newRecords.length;
    // row ids of selected rows after insertion
    const selected = getSelectedIds(table, x).map((id) => (id >= position ? id + k : id));
    x.records.splice(position - 1, 0, ...newRecords);
    rebuildRecords(table, x, selected);
  },
  delete_rows: function(table, x, args) {
    const rows = [].concat(args.rows || []).filter((id) => id >= 1 && id <= x.records.length);
    if (rows.length < 1) return;
    const removed = new Set(rows);
    const shift = (id) => id - rows.filter((r) => r < id).length;
    const selected = getSelectedIds(table, x).filter((id) => !removed.has(id)).map(shift);
    x.records = x.records.filter((record) => !removed.has(record[x.rowidField]));
    rebuildRecords(table, x, selected);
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
    table.updateFilterRules(rules);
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
    const sendSelection = () => {
      if (vtable && typeof config.selectionField === "string") {
        sendInput("selection", getSelection(vtable, config));
      }
    };

    return {

      renderValue: function(x) {

        // Release previous instance (e.g. when re-rendered by Shiny)
        observeBootstrap(false);
        if (vtable) {
          vtable.release();
          vtable = null;
        }

        const options = Object.assign({}, x.specs);
        options.columns = prepareEditors(prepareColumns(options.columns || []), x.fieldTypes);
        options.records = prepareRecords(options.records || [], options.columns);
        themeSpec = options.theme;
        const resolved = resolveTheme(themeSpec, el);
        if (resolved.theme !== undefined) {
          options.theme = resolved.theme;
        } else {
          delete options.theme;
        }
        observeBootstrap(resolved.bootstrap);

        config = {
          selectionField: x.selectionField,
          rowidField: x.rowidField,
          selectionType: null
        };
        if (typeof x.selectionField === "string") {
          const selCol = (options.columns || []).find((col) => col.field === x.selectionField);
          config.selectionType = selCol ? selCol.cellType : null;
        }

        config.records = options.records;
        config.filterRules = null;
        config.fieldTypes = x.fieldTypes || null;
        config.shadow = buildShadow(options.records, config.rowidField);
        vtable = new VTable.ListTable(el, options);
        const table = vtable;
        const EVENT_TYPE = VTable.ListTable.EVENT_TYPE;


        // Selection
        if (typeof config.selectionField === "string") {
          table.on(EVENT_TYPE.CHECKBOX_STATE_CHANGE, (args) => {
            if (args.field === config.selectionField) sendSelection();
          });
          table.on(EVENT_TYPE.RADIO_STATE_CHANGE, (args) => {
            if (args.field === config.selectionField) sendSelection();
          });
        }

        // Edits, sent by batch (e.g. several cells changed at once)
        let edits = [];
        let editsTimer = null;
        const flushEdits = () => {
          editsTimer = null;
          if (edits.length < 1) return;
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
        table.on(EVENT_TYPE.CHANGE_CELL_VALUE, (args) => {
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
        table.on(EVENT_TYPE.MOUSEDOWN_FILL_HANDLE, () => {
          fillSource = lastRange(table);
        });
        table.on(EVENT_TYPE.DRAG_FILL_HANDLE_END, () => {
          fillRange(table, fillSource, lastRange(table));
          fillSource = null;
        });

        // checkbox columns (vcol_checkbox()): clicks change values
        table.on(EVENT_TYPE.CHECKBOX_STATE_CHANGE, (args) => {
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
        table.on(EVENT_TYPE.CLICK_CELL, (args) => {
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

        // Sort
        table.on(EVENT_TYPE.AFTER_SORT, () => {
          sendInput("sort", getSortState(table));
        });
        sendInput("sort", getSortState(table));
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

      callProxy: function(method, args) {
        if (!vtable) return;
        const fun = proxyMethods[method];
        if (typeof fun !== "function") {
          console.warn("vtabler: unknown proxy method '" + method + "'.");
          return;
        }
        fun(vtable, config, args, this);
        if (method === "update_theme") return;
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
