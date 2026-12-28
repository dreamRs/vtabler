// Methods called from R with vtableProxy()

import {
  toRecords,
  prepareRecords,
  hasFilters,
  applyFilters,
  insertRecords,
  deleteRecords,
  buildShadow
} from "./records";
import { setSelection, clearSelection, syncCheckboxes } from "./selection";
import { evalFunction } from "./editors";
import { resetHistory } from "./history";
import { exportTable } from "./export";

export function getSortState(table) {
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

export const proxyMethods = {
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
