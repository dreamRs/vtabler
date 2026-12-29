// Context menu, items handled by vtabler (except copy, cut and paste)

import { ContextMenuPlugin } from "vtable-plugins-es/context-menu";
import { flattenColumns } from "./columns";
import { exportTable } from "./export";
import { prepareRecords, insertRecords, deleteRecords } from "./records";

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

// Before creating the table: add the plugin
export function prepareMenu(ctx, x, options) {
  ctx.menuHandlers = {};
  if (!x.contextMenu) return;
  const callbacks = {};
  const handle = (key) => (args) => {
    if (typeof ctx.menuHandlers[key] === "function") ctx.menuHandlers[key](args);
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
      id: "vtabler-context-menu-" + ctx.renders,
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

// Selected rows if the clicked cell is selected, otherwise the clicked row
function rowsFromMenu(table, config, args) {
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
}

function emptyRecord(table, config) {
  const rec = {};
  flattenColumns(table.options.columns).forEach((col) => {
    if (col.field !== config.selectionField) rec[col.field] = null;
  });
  return rec;
}

// Actions of menu items
export function attachMenu(ctx, x) {
  const { table, config, sendInput } = ctx;
  if (!x.contextMenu) return;

  const insertRow = (args, below) => {
    const rows = rowsFromMenu(table, config, args);
    if (rows.length < 1) return;
    ctx.flushEdits();
    const position = below ? Math.max(...rows) + 1 : Math.min(...rows);
    insertRecords(table, config, prepareRecords([emptyRecord(table, config)], table.options.columns), position);
    sendInput("rows", { action: "add", position: position, n: 1 });
    ctx.sendSelection();
  };
  ctx.menuHandlers = {
    insert_row_above: (args) => insertRow(args, false),
    insert_row_below: (args) => insertRow(args, true),
    delete_row: (args) => {
      const rows = rowsFromMenu(table, config, args);
      if (rows.length < 1) return;
      ctx.flushEdits();
      const deleted = deleteRecords(table, config, rows);
      if (deleted.length > 0) {
        sendInput("rows", { action: "delete", rows: deleted });
        ctx.sendSelection();
      }
    },
    undo: () => ctx.applyHistory("undo"),
    redo: () => ctx.applyHistory("redo"),
    export_csv: () => exportTable(table, config, Object.assign({ format: "csv" }, x.export || {})),
    export_excel: () => exportTable(table, config, Object.assign({}, x.export || {}, { format: "xlsx" }))
  };
  (x.contextMenu.items || []).forEach((item) => {
    if (!item.custom) return;
    ctx.menuHandlers["custom:" + item.key] = (args) => {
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
}
