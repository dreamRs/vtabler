// Cell editors: conversion and validation of values, fill handle

import { InputEditor, DateInputEditor, ListEditor, TextAreaEditor } from "@visactor/vtable-editors";
import { flattenColumns } from "./columns";

export function evalFunction(code) {
  return new Function("return (" + code + ");")();
}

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

// Convert and validate a value changed without editor (paste, fill handle)
export function checkValue(value, old, record, type, editor) {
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
export function lastRange(table) {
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
export function fillRange(table, src, dst) {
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
export function prepareEditors(columns, fieldTypes) {
  flattenColumns(columns).forEach((col) => {
    const spec = col.editor;
    if (spec && typeof spec === "object" && spec.vtabler_editor !== undefined) {
      col.editor = createEditor(spec, (fieldTypes || {})[col.field] || "character");
    }
  });
  return columns;
}

export function isEditing(table) {
  const manager = table.editorManager;
  return !!(manager && manager.editingEditor);
}
