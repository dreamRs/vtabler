// Column filters: an icon in headers opens a popup with a control
// depending on the type of the column (range slider, list of values, text, dates)
import * as VTable from "@visactor/vtable";
import { flattenColumns } from "./columns";

const ICON = "vtabler_filter";
const ICON_ACTIVE = "vtabler_filter_active";
const NA_KEY = "\u0000NA";

let iconsRegistered = false;
function registerIcons() {
  if (iconsRegistered) return;
  iconsRegistered = true;
  const svg = (color) =>
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="' +
    color +
    '" d="M3 5h18l-7 8.5V19l-4 2v-7.5z"/></svg>';
  const icon = (name, color) => ({
    name: name,
    type: "svg",
    width: 14,
    height: 14,
    marginLeft: 4,
    marginRight: 2,
    positionType: VTable.TYPES.IconPosition.right,
    cursor: "pointer",
    interactive: true,
    svg: svg(color)
  });
  VTable.register.icon(ICON, icon(ICON, "#9AA0A6"));
  VTable.register.icon(ICON_ACTIVE, icon(ICON_ACTIVE, "#1C7ED6"));
}

let styleInjected = false;
function injectStyle() {
  if (styleInjected) return;
  styleInjected = true;
  const css = `
.vtabler-filter-popup {
  position: fixed; z-index: 1090; width: 260px; max-width: 100vw; max-height: 100vh; overflow-y: auto; box-sizing: border-box;
  padding: 10px; border-radius: 6px; font-size: 13px; line-height: 1.3;
  background: var(--bs-body-bg, #fff); color: var(--bs-body-color, #212529);
  border: 1px solid var(--bs-border-color, #dee2e6); box-shadow: 0 4px 14px rgba(0,0,0,.15);
  font-family: var(--bs-body-font-family, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif);
}
.vtabler-filter-popup * { box-sizing: border-box; }
.vtabler-filter-popup input[type=text], .vtabler-filter-popup input[type=number], .vtabler-filter-popup input[type=date] {
  width: 100%; min-width: 0; padding: 4px; font-size: 13px; border-radius: 4px;
  border: 1px solid var(--bs-border-color, #ced4da); background: var(--bs-body-bg, #fff); color: inherit;
}
.vtabler-filter-row { display: flex; gap: 6px; align-items: center; margin-top: 6px; }
.vtabler-filter-row > label { flex: 1; min-width: 0; margin: 0; font-weight: normal; font-size: 11px; opacity: .75; }
.vtabler-filter-list { max-height: 200px; overflow-y: auto; margin-top: 6px; border-top: 1px solid var(--bs-border-color, #eee); padding-top: 4px; }
.vtabler-filter-list label, .vtabler-filter-check { display: flex; gap: 6px; align-items: center; padding: 2px 0; cursor: pointer; }
.vtabler-filter-list label span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.vtabler-filter-empty { opacity: .6; padding: 4px 0; }
.vtabler-filter-footer { display: flex; justify-content: flex-end; margin-top: 8px; }
.vtabler-filter-footer button {
  font-size: 12px; padding: 3px 10px; border-radius: 4px; cursor: pointer;
  border: 1px solid var(--bs-border-color, #ced4da); background: transparent; color: inherit;
}
.vtabler-filter-slider { position: relative; height: 24px; margin: 6px 4px 0 4px; }
.vtabler-filter-slider .vtabler-track { position: absolute; top: 10px; left: 0; right: 0; height: 4px; border-radius: 2px; background: var(--bs-secondary-bg, #dee2e6); }
.vtabler-filter-slider .vtabler-range { position: absolute; top: 10px; height: 4px; border-radius: 2px; background: var(--bs-primary, #1c7ed6); }
.vtabler-filter-slider input[type=range] {
  position: absolute; left: 0; top: 0; width: 100%; height: 24px; margin: 0;
  background: none; pointer-events: none; -webkit-appearance: none; appearance: none;
}
.vtabler-filter-slider input[type=range]::-webkit-slider-runnable-track { background: none; height: 24px; }
.vtabler-filter-slider input[type=range]::-moz-range-track { background: none; }
.vtabler-filter-slider input[type=range]::-webkit-slider-thumb {
  -webkit-appearance: none; pointer-events: auto; width: 14px; height: 14px; margin-top: 5px; border-radius: 50%;
  background: var(--bs-body-bg, #fff); border: 2px solid var(--bs-primary, #1c7ed6); cursor: pointer;
}
.vtabler-filter-slider input[type=range]::-moz-range-thumb {
  pointer-events: auto; width: 12px; height: 12px; border-radius: 50%;
  background: var(--bs-body-bg, #fff); border: 2px solid var(--bs-primary, #1c7ed6); cursor: pointer;
}
`;
  const style = document.createElement("style");
  style.id = "vtabler-filter-style";
  style.textContent = css;
  document.head.appendChild(style);
}

function isMissing(v) {
  return v === null || v === undefined || (typeof v === "number" && isNaN(v));
}

function valueKey(v) {
  if (isMissing(v)) return NA_KEY;
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  return String(v);
}

const dayFormatters = {};
// Dates are sent as "YYYY-MM-DD", date-times in UTC (ISO 8601): use their day in timeZone
function dateKey(v, timeZone) {
  if (isMissing(v)) return null;
  const s = String(v);
  if (!timeZone || s.length <= 10) return s.slice(0, 10);
  const date = new Date(s);
  if (isNaN(date.getTime())) return s.slice(0, 10);
  // Swedish locale: "YYYY-MM-DD"
  if (!dayFormatters[timeZone]) dayFormatters[timeZone] = new Intl.DateTimeFormat("sv-SE", { timeZone: timeZone });
  return dayFormatters[timeZone].format(date);
}

function niceStep(range) {
  if (!(range > 0)) return 1;
  const raw = range / 100;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * pow;
}

function roundTo(value, step) {
  const decimals = Math.max(0, -Math.floor(Math.log10(step)));
  return Number(value.toFixed(Math.min(decimals + 1, 10)));
}

// Statistics on values of a column, used to build controls
function columnStats(records, field, spec) {
  let min = Infinity;
  let max = -Infinity;
  let hasNA = false;
  let integers = true;
  const distinct = new Map();
  records.forEach((record) => {
    const v = record[field];
    if (isMissing(v)) {
      hasNA = true;
      return;
    }
    if (spec.vtabler_filter === "range") {
      const n = Number(v);
      if (isNaN(n)) return;
      if (n < min) min = n;
      if (n > max) max = n;
      if (!Number.isInteger(n)) integers = false;
    } else if (spec.vtabler_filter === "date") {
      const d = dateKey(v, spec.timeZone);
      if (min === Infinity || d < min) min = d;
      if (max === -Infinity || d > max) max = d;
    } else if (spec.vtabler_filter === "values") {
      const key = valueKey(v);
      distinct.set(key, (distinct.get(key) || 0) + 1);
    }
  });
  return { min, max, hasNA, integers, distinct };
}

// State of a filter is active if it removes something
export function isActive(state) {
  if (!state) return false;
  switch (state.type) {
    case "range":
    case "date":
      return state.min !== null || state.max !== null || state.na === false;
    case "values":
      return Array.isArray(state.values);
    case "text":
      return typeof state.text === "string" && state.text.trim() !== "";
    default:
      return false;
  }
}

function matches(state, v) {
  switch (state.type) {
    case "range": {
      if (isMissing(v)) return state.na !== false;
      const n = Number(v);
      if (state.min !== null && n < state.min) return false;
      if (state.max !== null && n > state.max) return false;
      return true;
    }
    case "date": {
      if (isMissing(v)) return state.na !== false;
      const d = dateKey(v, state.timeZone);
      if (state.min !== null && d < state.min) return false;
      if (state.max !== null && d > state.max) return false;
      return true;
    }
    case "values":
      return state.valuesSet.has(valueKey(v));
    case "text":
      if (isMissing(v)) return false;
      return String(v).toLowerCase().indexOf(state.text.trim().toLowerCase()) >= 0;
    default:
      return true;
  }
}

// Predicate combining active column filters, or null if none
export function makePredicate(states) {
  const active = Object.keys(states || {}).filter((field) => isActive(states[field]));
  if (active.length < 1) return null;
  active.forEach((field) => {
    const s = states[field];
    if (s.type === "values") s.valuesSet = new Set(s.values);
  });
  return (record) => active.every((field) => matches(states[field], record[field]));
}

// Active filters, as sent to Shiny
export function activeFilters(states) {
  const res = {};
  Object.keys(states || {}).forEach((field) => {
    const s = states[field];
    if (!isActive(s)) return;
    if (s.type === "values") {
      const values = s.values.filter((v) => v !== NA_KEY);
      res[field] = { type: s.type, values: values, na: s.values.indexOf(NA_KEY) >= 0 };
    } else if (s.type === "text") {
      res[field] = { type: s.type, text: s.text.trim() };
    } else {
      res[field] = { type: s.type, min: s.min, max: s.max, na: s.na !== false };
    }
  });
  return Object.keys(res).length > 0 ? res : null;
}

export function filterSpecs(columns) {
  const specs = {};
  flattenColumns(columns).forEach((col) => {
    if (col.vtablerFilter && typeof col.vtablerFilter === "object") specs[col.field] = col.vtablerFilter;
  });
  return specs;
}

// icons can be missing, a single one, an array or a function
function addIcon(icons, icon) {
  if (typeof icons === "function") return (args) => addIcon(icons(args), icon);
  return (Array.isArray(icons) ? icons : icons ? [icons] : []).concat([icon]);
}

// Set icons in headers of filterable columns, returns true if something changed
export function setHeaderIcons(columns, specs, states) {
  registerIcons();
  let changed = false;
  flattenColumns(columns).forEach((col) => {
    if (!specs[col.field]) return;
    const icon = isActive(states[col.field]) ? ICON_ACTIVE : ICON;
    if (col.vtablerFilterIcon === icon) return;
    // keep icons set by the user
    if (col.vtablerFilterIcon === undefined) col.vtablerHeaderIcon = col.headerIcon;
    col.vtablerFilterIcon = icon;
    col.headerIcon = addIcon(col.vtablerHeaderIcon, icon);
    changed = true;
  });
  return changed;
}

export function isFilterIcon(name) {
  return name === ICON || name === ICON_ACTIVE;
}

function el(tag, attrs, children) {
  const node = document.createElement(tag);
  Object.keys(attrs || {}).forEach((key) => {
    if (key === "text") node.textContent = attrs[key];
    else if (key === "className") node.className = attrs[key];
    else node.setAttribute(key, attrs[key]);
  });
  (children || []).forEach((child) => child && node.appendChild(child));
  return node;
}

function debounce(fun, wait) {
  let timer = null;
  return (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fun(...args);
    }, wait);
  };
}

// Popup with the control of one column
export class FilterPopup {
  constructor(container, labels) {
    injectStyle();
    this.container = container;
    this.labels = labels || {};
    this.node = null;
    this.field = null;
    this.lastClosedField = null;
    this.lastClosedTime = 0;
    this.onDocDown = (e) => {
      if (this.node && !this.node.contains(e.target)) this.close();
    };
    this.onKey = (e) => {
      if (e.key === "Escape") this.close();
    };
    // the popup follows its header when the page is scrolled or resized
    this.onMove = (e) => {
      if (this.node && e.target instanceof Node && this.node.contains(e.target)) return;
      this.place();
    };
  }

  isOpen(field) {
    return this.node !== null && (field === undefined || this.field === field);
  }

  // true if the popup of this field was closed by the click on its own icon
  recentlyClosed(field) {
    return this.lastClosedField === field && Date.now() - this.lastClosedTime < 500;
  }

  close() {
    if (this.node) {
      this.lastClosedField = this.field;
      this.lastClosedTime = Date.now();
      this.node.remove();
      this.node = null;
      this.field = null;
      document.removeEventListener("mousedown", this.onDocDown, true);
      document.removeEventListener("keydown", this.onKey, true);
      window.removeEventListener("scroll", this.onMove, true);
      window.removeEventListener("resize", this.onMove);
    }
  }

  // The popup is outside of the table, which hides what overflows. Dialogs and full screen
  // cards keep the focus inside them: the popup goes in the one containing the table.
  host() {
    return this.container.closest("dialog, .modal, .offcanvas, [data-full-screen=true]") || document.body;
  }

  // Under the header cell, or higher if there is not enough space below
  place() {
    if (!this.node) return;
    if (!this.container.isConnected) {
      this.close();
      return;
    }
    const rect = this.getRect();
    const box = this.container.getBoundingClientRect();
    const width = this.node.offsetWidth;
    const height = this.node.offsetHeight;
    const maxLeft = document.documentElement.clientWidth - width;
    const maxTop = window.innerHeight - height;
    const left = box.left + rect.left + rect.width - width;
    const top = box.top + rect.top + rect.height + 2;
    this.node.style.left = Math.max(0, Math.min(left, maxLeft)) + "px";
    this.node.style.top = Math.max(0, Math.min(top, maxTop)) + "px";
  }

  contains(target) {
    return this.node !== null && this.node.contains(target);
  }

  open(records, field, spec, state, getRect, onChange) {
    this.close();
    this.field = field;
    this.getRect = getRect;
    const L = this.labels;
    const node = el("div", { className: "vtabler-filter-popup" });
    // keyboard and mouse events in the popup should not reach the table
    ["keydown", "keyup", "keypress", "mousedown", "pointerdown", "wheel", "contextmenu"].forEach((type) => {
      node.addEventListener(type, (e) => e.stopPropagation());
    });
    const stats = columnStats(records, field, spec);
    const apply = (newState) => onChange(field, newState);
    const applyDebounced = debounce(apply, 150);
    let current = Object.assign({ type: spec.vtabler_filter }, state || {});

    if (spec.vtabler_filter === "range") {
      this.buildRange(node, stats, spec, current, applyDebounced, L);
    } else if (spec.vtabler_filter === "date") {
      this.buildDate(node, stats, spec, current, applyDebounced, L);
    } else if (spec.vtabler_filter === "values") {
      this.buildValues(node, stats, spec, current, apply, L);
    } else {
      const input = el("input", { type: "text", placeholder: L.contains || "Contains..." });
      input.value = current.text || "";
      input.addEventListener("input", () => {
        current = { type: "text", text: input.value };
        applyDebounced(current);
      });
      node.appendChild(input);
      setTimeout(() => input.focus(), 0);
    }

    const reset = el("button", { type: "button", text: L.reset || "Reset" });
    reset.addEventListener("click", () => {
      apply(null);
      this.close();
    });
    node.appendChild(el("div", { className: "vtabler-filter-footer" }, [reset]));

    // same Bootstrap color mode as the table
    const mode = this.container.closest("[data-bs-theme]");
    if (mode) node.setAttribute("data-bs-theme", mode.getAttribute("data-bs-theme"));
    this.host().appendChild(node);
    this.node = node;
    this.place();
    document.addEventListener("mousedown", this.onDocDown, true);
    document.addEventListener("keydown", this.onKey, true);
    window.addEventListener("scroll", this.onMove, true);
    window.addEventListener("resize", this.onMove);
  }

  buildRange(node, stats, spec, current, apply, L) {
    if (stats.min === Infinity) {
      node.appendChild(el("div", { className: "vtabler-filter-empty", text: L.no_values || "No values" }));
      return;
    }
    const step = spec.step || (stats.integers ? 1 : niceStep(stats.max - stats.min));
    const lo = stats.min;
    const hi = stats.max;
    const minVal = current.min !== null && current.min !== undefined ? current.min : lo;
    const maxVal = current.max !== null && current.max !== undefined ? current.max : hi;
    const slider = el("div", { className: "vtabler-filter-slider" });
    const track = el("div", { className: "vtabler-track" });
    const range = el("div", { className: "vtabler-range" });
    const r1 = el("input", { type: "range", min: lo, max: hi, step: step });
    const r2 = el("input", { type: "range", min: lo, max: hi, step: step });
    r1.value = minVal;
    r2.value = maxVal;
    slider.appendChild(track);
    slider.appendChild(range);
    slider.appendChild(r1);
    slider.appendChild(r2);
    const n1 = el("input", { type: "number", step: "any" });
    const n2 = el("input", { type: "number", step: "any" });
    n1.value = minVal;
    n2.value = maxVal;
    const row = el("div", { className: "vtabler-filter-row" }, [
      el("label", {}, [el("div", { text: L.min || "Min" }), n1]),
      el("label", {}, [el("div", { text: L.max || "Max" }), n2])
    ]);
    node.appendChild(slider);
    node.appendChild(row);
    let na = current.na !== false;
    const paint = () => {
      const a = (Number(r1.value) - lo) / (hi - lo || 1);
      const b = (Number(r2.value) - lo) / (hi - lo || 1);
      range.style.left = a * 100 + "%";
      range.style.width = Math.max(0, b - a) * 100 + "%";
    };
    const emit = () => {
      let a = Number(n1.value);
      let b = Number(n2.value);
      if (isNaN(a)) a = lo;
      if (isNaN(b)) b = hi;
      if (a > b) [a, b] = [b, a];
      apply({
        type: "range",
        // bounds equal to data range are not filters (new data can go beyond)
        min: a <= lo ? null : a,
        max: b >= hi ? null : b,
        na: na
      });
    };
    const fromSlider = (which) => {
      let a = Number(r1.value);
      let b = Number(r2.value);
      if (a > b) {
        if (which === 1) r1.value = a = b;
        else r2.value = b = a;
      }
      n1.value = a <= lo ? lo : roundTo(a, step);
      n2.value = b >= hi ? hi : roundTo(b, step);
      paint();
      emit();
    };
    r1.addEventListener("input", () => fromSlider(1));
    r2.addEventListener("input", () => fromSlider(2));
    const fromNumber = () => {
      r1.value = n1.value;
      r2.value = n2.value;
      paint();
      emit();
    };
    n1.addEventListener("input", fromNumber);
    n2.addEventListener("input", fromNumber);
    paint();
    if (stats.hasNA) {
      node.appendChild(this.naCheckbox(na, (checked) => {
        na = checked;
        emit();
      }, L));
    }
  }

  buildDate(node, stats, spec, current, apply, L) {
    const d1 = el("input", { type: "date" });
    const d2 = el("input", { type: "date" });
    if (stats.min !== Infinity) {
      d1.min = d2.min = stats.min;
      d1.max = d2.max = stats.max;
    }
    d1.value = current.min || (stats.min !== Infinity ? stats.min : "");
    d2.value = current.max || (stats.max !== -Infinity ? stats.max : "");
    node.appendChild(
      el("div", { className: "vtabler-filter-row" }, [
        el("label", {}, [el("div", { text: L.from || "From" }), d1]),
        el("label", {}, [el("div", { text: L.to || "To" }), d2])
      ])
    );
    let na = current.na !== false;
    const emit = () => {
      let a = d1.value || null;
      let b = d2.value || null;
      if (a && b && a > b) [a, b] = [b, a];
      apply({
        type: "date",
        timeZone: spec.timeZone,
        min: a && stats.min !== Infinity && a <= stats.min ? null : a,
        max: b && stats.max !== -Infinity && b >= stats.max ? null : b,
        na: na
      });
    };
    d1.addEventListener("change", emit);
    d2.addEventListener("change", emit);
    if (stats.hasNA) {
      node.appendChild(this.naCheckbox(na, (checked) => {
        na = checked;
        emit();
      }, L));
    }
  }

  buildValues(node, stats, spec, current, apply, L) {
    // values from R (factor levels, logical) then values found in data
    const keys = [];
    const seen = new Set();
    [].concat(spec.values || []).forEach((v) => {
      const key = valueKey(v);
      if (!seen.has(key)) {
        seen.add(key);
        keys.push(key);
      }
    });
    Array.from(stats.distinct.keys())
      .sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }))
      .forEach((key) => {
        if (!seen.has(key)) {
          seen.add(key);
          keys.push(key);
        }
      });
    if (stats.hasNA) keys.push(NA_KEY);
    const all = keys.slice();
    let selected = new Set(Array.isArray(current.values) ? current.values : all);

    let search = null;
    if (spec.search !== false && keys.length > 5) {
      search = el("input", { type: "text", placeholder: L.search || "Search..." });
      node.appendChild(search);
      setTimeout(() => search.focus(), 0);
    }
    const allBox = el("input", { type: "checkbox" });
    const allLabel = el("label", { className: "vtabler-filter-check" }, [allBox, el("span", { text: L.select_all || "Select all" })]);
    node.appendChild(allLabel);
    const list = el("div", { className: "vtabler-filter-list" });
    node.appendChild(list);
    const boxes = new Map();
    keys.forEach((key) => {
      const box = el("input", { type: "checkbox" });
      box.checked = selected.has(key);
      const label = key === NA_KEY ? L.missing || "(Missing)" : key;
      const count = stats.distinct.get(key);
      const item = el("label", { title: label }, [box, el("span", { text: label + (count !== undefined ? " (" + count + ")" : "") })]);
      item.dataset.key = key;
      boxes.set(key, { box, item, label: String(label).toLowerCase() });
      list.appendChild(item);
      box.addEventListener("change", () => {
        if (box.checked) selected.add(key);
        else selected.delete(key);
        refreshAll();
        emit();
      });
    });
    const visibleKeys = () => keys.filter((key) => boxes.get(key).item.style.display !== "none");
    const refreshAll = () => {
      const visible = visibleKeys();
      const n = visible.filter((key) => selected.has(key)).length;
      allBox.checked = visible.length > 0 && n === visible.length;
      allBox.indeterminate = n > 0 && n < visible.length;
    };
    const emit = () => {
      const values = all.filter((key) => selected.has(key));
      apply({ type: "values", values: values.length === all.length ? null : values });
    };
    allBox.addEventListener("change", () => {
      visibleKeys().forEach((key) => {
        if (allBox.checked) selected.add(key);
        else selected.delete(key);
        boxes.get(key).box.checked = allBox.checked;
      });
      refreshAll();
      emit();
    });
    if (search) {
      search.addEventListener("input", () => {
        const q = search.value.trim().toLowerCase();
        keys.forEach((key) => {
          const b = boxes.get(key);
          b.item.style.display = q === "" || b.label.indexOf(q) >= 0 ? "" : "none";
        });
        refreshAll();
      });
    }
    if (keys.length < 1) list.appendChild(el("div", { className: "vtabler-filter-empty", text: L.no_values || "No values" }));
    refreshAll();
  }

  naCheckbox(checked, onChange, L) {
    const box = el("input", { type: "checkbox" });
    box.checked = checked;
    box.addEventListener("change", () => onChange(box.checked));
    const label = el("label", { className: "vtabler-filter-check" }, [box, el("span", { text: L.missing || "(Missing)" })]);
    label.style.marginTop = "6px";
    return label;
  }
}
