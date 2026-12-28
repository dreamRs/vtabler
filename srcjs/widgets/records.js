// Data: conversion from R, filters, rows added or deleted

import { setHeaderIcons, makePredicate } from "./filters";
import { flattenColumns } from "./columns";
import { setSelection, getSelectedIds } from "./selection";
import { resetHistory } from "./history";

// Records come column-wise from R (an object of arrays, one per variable):
// one object per row (faster than HTMLWidgets.dataframeToD3() for large data)
export function toRecords(data) {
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

// Sparkline cells: arrays of numbers -> arrays of {x, y}
export function prepareRecords(records, columns) {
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

// Filters from vtable_filter() (x.filterRules) combined with column filters
export function hasFilters(x) {
  return (x.filterRules && x.filterRules.length > 0) || makePredicate(x.columnFilterStates) !== null;
}

export function applyFilters(table, x) {
  const rules = (x.filterRules || []).slice();
  const predicate = makePredicate(x.columnFilterStates);
  if (predicate) rules.push({ filterFunc: predicate });
  table.updateFilterRules(rules);
  if (x.filterSpecs) {
    const columns = table.options.columns;
    if (setHeaderIcons(columns, x.filterSpecs, x.columnFilterStates || {})) table.updateColumns(columns);
  }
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
export function insertRecords(table, x, newRecords, position) {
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

export function deleteRecords(table, x, rows) {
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

// History of edits by row id and field: not affected by sorting or filtering.
// Cleared when rows are added or deleted, or when data is updated.

// Editable cells or checkbox columns (other than the selection column)
export function needsShadow(columns, selectionField) {
  return flattenColumns(columns).some((col) => {
    return (col.editor !== undefined && col.editor !== null) ||
      (col.cellType === "checkbox" && col.field !== selectionField);
  });
}

// Copy of values by row id, to report previous values of edited cells
// (VTable's rawValue can be wrong when the table is filtered)
export function buildShadow(records, rowidField) {
  const shadow = new Map();
  (records || []).forEach((record) => {
    if (record && record[rowidField] !== undefined) {
      shadow.set(record[rowidField], Object.assign({}, record));
    }
  });
  return shadow;
}
