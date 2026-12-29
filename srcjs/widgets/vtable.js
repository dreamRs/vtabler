import "widgets";
import * as VTable from "@visactor/vtable";
import { prepareColumns } from "./columns";
import { attachColumnFilters, prepareColumnFilters } from "./column-filters";
import { createContext } from "./context";
import { attachEditing, listenHistoryKeys } from "./editing";
import { prepareEditors } from "./editors";
import { resetHistory } from "./history";
import { attachIcons, prepareIcons } from "./icons";
import { attachKeyboard, prepareKeyboard } from "./keyboard";
import { attachMenu, prepareMenu } from "./menu";
import { getSortState, proxyMethods } from "./proxy";
import { buildShadow, needsShadow, prepareRecords, toRecords } from "./records";
import { attachSelection, prepareSelection } from "./selection";
import { createThemeManager } from "./theme";

// used by the optional Excel export bundle (vtabler-excel.js)
window.vtablerVTable = VTable;

// Options of the VTable instance, from the specification sent by R
function createOptions(ctx, x, theme) {
  const options = Object.assign({}, x.specs);
  options.columns = prepareEditors(prepareColumns(options.columns || []), x.fieldTypes);
  options.records = prepareRecords(toRecords(options.records), options.columns);
  options.theme = theme.set(options.theme);
  if (options.theme === undefined) {
    // an updated instance would keep its previous theme
    if (ctx.table) options.theme = VTable.themes.DEFAULT;
    else delete options.theme;
  }
  return options;
}

// Clicks on body cells
function attachClick(ctx) {
  const { table, config } = ctx;
  ctx.listen(VTable.ListTable.EVENT_TYPE.CLICK_CELL, (args) => {
    if (args.row < table.columnHeaderLevelCount) return;
    if (args.field === config.selectionField) return;
    const record = table.getRecordByCell(args.col, args.row);
    if (!record || record.vtableMerge) return;
    ctx.sendInput("click", {
      row: record[config.rowidField],
      field: args.field,
      value: record[args.field]
    });
  });
}

function attachSort(ctx) {
  const sendSort = () => ctx.sendInput("sort", getSortState(ctx.table));
  ctx.listen(VTable.ListTable.EVENT_TYPE.AFTER_SORT, sendSort);
  sendSort();
}

HTMLWidgets.widget({

  name: "vtable",

  type: "output",

  factory: function(el, width, height) {

    const ctx = createContext(el);
    const theme = createThemeManager(ctx);
    listenHistoryKeys(ctx);

    return {

      renderValue: function(x) {

        ctx.cleanup();
        ctx.renders++;

        const options = createOptions(ctx, x, theme);
        const config = {
          rowidField: x.rowidField,
          fieldTypes: x.fieldTypes || null,
          undo: x.undo === true,
          records: options.records,
          filterRules: null
        };
        ctx.config = config;
        resetHistory(config);

        // Features changing options
        prepareMenu(ctx, x, options);
        prepareKeyboard(ctx, x, options);
        prepareSelection(ctx, x, options);
        prepareIcons(ctx, options);
        prepareColumnFilters(ctx, x, options);

        // copy of values only needed to report previous values of edited cells
        config.shadow = needsShadow(options.columns, config.selectionField) ?
          buildShadow(options.records, config.rowidField) : null;

        // When rendered again (e.g. by Shiny), the instance is kept and updated with
        // updateOption(): VTable does not free memory of a released instance
        if (ctx.table) {
          ctx.table.updateOption(options);
        } else {
          ctx.table = new VTable.ListTable(el, options);
        }

        // Features using the table
        attachKeyboard(ctx);
        attachSelection(ctx);
        attachEditing(ctx);
        attachClick(ctx);
        attachIcons(ctx);
        attachMenu(ctx, x);
        attachColumnFilters(ctx);
        attachSort(ctx);

        // A table rendered again has no selection nor column filters: reset inputs
        if (typeof config.selectionField === "string" || ctx.renders > 1) ctx.resetInput("selection");
        if (x.columnFilters || ctx.renders > 1) ctx.resetInput("filters");
      },

      resize: function(width, height) {
        if (ctx.table) ctx.table.resize();
      },

      getWidget: function() {
        return ctx.table;
      },

      setTheme: function(spec, update) {
        const resolved = theme.set(spec);
        if (update && ctx.table) {
          ctx.table.updateTheme(resolved !== undefined ? resolved : VTable.themes.DEFAULT);
        }
      },

      applyHistory: function(direction) {
        return ctx.applyHistory(direction);
      },

      callProxy: function(method, args) {
        if (!ctx.table) return;
        const fun = proxyMethods[method];
        if (typeof fun !== "function") {
          console.warn("vtabler: unknown proxy method '" + method + "'.");
          return;
        }
        // edits not sent yet were made before this call (e.g. before rows are deleted)
        ctx.flushEdits();
        fun(ctx.table, ctx.config, args, this);
        if (method === "update_theme" || method === "export" || method === "undo" || method === "redo") return;
        if (method === "clear_column_filters") {
          if (ctx.filterPopup) ctx.filterPopup.close();
          ctx.sendInput("filters", null);
        }
        if (method === "sort") {
          ctx.sendInput("sort", getSortState(ctx.table));
        } else {
          // data, filter and selection updates can change selected rows
          ctx.sendSelection();
        }
      }

    };
  }
});
