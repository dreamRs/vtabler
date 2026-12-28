// Selected rows (checkboxes and radio buttons), and state of checkbox columns

import * as VTable from "@visactor/vtable";
import { flattenColumns } from "./columns";

// Body rows of the table, with the record and its row id
export function forEachBodyRow(table, col, callback) {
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
export function getSelection(table, x) {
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

export function setSelection(table, x, rows) {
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

export function clearSelection(table, x) {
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

export function getSelectedIds(table, x) {
  if (typeof x.selectionField !== "string") return [];
  const sel = getSelection(table, x);
  return sel === null ? [] : [].concat(sel);
}

// Checkboxes keep a state of their own once displayed: update it when values are changed
// without a click. changes: array of {row (row id), field, value}
export function syncCheckboxes(table, x, changes) {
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

// Before creating the table: type of selection
export function prepareSelection(ctx, x, options) {
  const config = ctx.config;
  config.selectionField = x.selectionField;
  config.selectionType = null;
  if (typeof x.selectionField !== "string") return;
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

export function attachSelection(ctx) {
  const { table, config, listen, sendSelection } = ctx;
  if (typeof config.selectionField !== "string") return;
  const EVENT_TYPE = VTable.ListTable.EVENT_TYPE;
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
