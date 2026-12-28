import "widgets";
import * as VTable from "@visactor/vtable";
import { ContextMenuPlugin } from "vtable-plugins-es/context-menu";
import { FilterPopup, filterSpecs, setHeaderIcons, activeFilters, isFilterIcon } from "./filters";
import { flattenColumns, prepareColumns } from "./columns";
import { resolveTheme } from "./theme";
import {
  toRecords,
  prepareRecords,
  applyFilters,
  insertRecords,
  deleteRecords,
  needsShadow,
  buildShadow
} from "./records";
import {
  fastSelection,
  updateHeaderSelection,
  setCheckedRecords,
  getSelection,
  syncCheckboxes
} from "./selection";
import { getSortState, proxyMethods } from "./proxy";
import { ExcelKeyboardPlugin } from "./keyboard";
import { checkValue, lastRange, fillRange, prepareEditors, isEditing } from "./editors";
import { resetHistory, pushHistory } from "./history";
import { exportTable } from "./export";
import { MENU_KEYS, menuItems } from "./menu";

// used by the optional Excel export bundle (vtabler-excel.js)
window.vtablerVTable = VTable;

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
