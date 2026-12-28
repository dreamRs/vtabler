// Values changed in the table: sent to R, undo and redo

import * as VTable from "@visactor/vtable";
import { flattenColumns } from "./columns";
import { checkValue, lastRange, fillRange, isEditing } from "./editors";
import { pushHistory } from "./history";
import { syncCheckboxes } from "./selection";

// Previous values of a row, null if the table is not editable
function previousValues(config, rowid) {
  return config.shadow && config.shadow.has(rowid) ? config.shadow.get(rowid) : null;
}

function sendEdits(ctx, edits) {
  ctx.sendInput("edit", {
    row: edits.map((e) => e.row),
    field: edits.map((e) => e.field),
    value: edits.map((e) => e.value),
    old: edits.map((e) => e.old)
  });
}

export function attachEditing(ctx) {
  const { table, config, listen } = ctx;
  const EVENT_TYPE = VTable.ListTable.EVENT_TYPE;

  // Edits, sent by batch (e.g. several cells changed at once)
  let edits = [];
  let editsTimer = null;
  ctx.flushEdits = () => {
    clearTimeout(editsTimer);
    editsTimer = null;
    if (edits.length < 1) return;
    const batch = edits;
    edits = [];
    pushHistory(config, batch);
    sendEdits(ctx, batch);
  };
  // edits not sent yet belong to this render, not to the next one
  ctx.onCleanup(ctx.flushEdits);
  const pushEdit = (rowid, field, value, old) => {
    edits.push({ row: rowid, field: field, value: value, old: old });
    if (editsTimer === null) editsTimer = setTimeout(ctx.flushEdits, 0);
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
    const prev = previousValues(config, rowid);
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
    const prev = previousValues(config, rowid);
    const old = prev ? (prev[args.field] === undefined ? null : prev[args.field]) : record[args.field];
    if (old === value) return;
    record[args.field] = value;
    if (prev) prev[args.field] = value;
    pushEdit(rowid, args.field, value, old);
  });

  // Undo / redo: apply previous (or next) values by row id, send them as edits
  ctx.applyHistory = (direction) => {
    const undo = direction === "undo";
    // before reading the stacks: a new edit empties the redo stack
    ctx.flushEdits();
    const from = undo ? config.undoStack : config.redoStack;
    const to = undo ? config.redoStack : config.undoStack;
    if (!from || from.length < 1) return false;
    const batch = from.pop();
    const changes = (undo ? batch.slice().reverse() : batch).map((e) => ({
      row: e.row,
      field: e.field,
      value: undo ? e.old : e.value,
      old: undo ? e.value : e.old
    }));
    changes.forEach((c) => {
      table.changeCellValueBySource(c.row - 1, c.field, c.value, false);
      const prev = previousValues(config, c.row);
      if (prev) prev[c.field] = c.value;
    });
    syncCheckboxes(table, config, changes);
    table.renderWithRecreateCells();
    to.push(batch);
    sendEdits(ctx, changes);
    return true;
  };
}

// Undo / redo with keyboard (Ctrl+Z, Ctrl+Y or Ctrl+Shift+Z), when not editing a cell.
// The element is the same for all renders: call it once.
export function listenHistoryKeys(ctx) {
  ctx.el.addEventListener(
    "keydown",
    (e) => {
      if (!ctx.table || !ctx.config.undo || isEditing(ctx.table)) return;
      if (e.target && e.target.closest && e.target.closest(".vtabler-filter-popup")) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = (e.key || "").toLowerCase();
      if (key === "z" && !e.shiftKey) ctx.applyHistory("undo");
      else if (key === "y" || (key === "z" && e.shiftKey)) ctx.applyHistory("redo");
      else return;
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
}
