import "widgets";
import * as VTable from "@visactor/vtable";

// Resolve theme: a name of a built-in theme or an object of properties
function getTheme(theme) {
  if (typeof theme === "string") {
    const builtin = VTable.themes[theme.toUpperCase()];
    if (builtin === undefined) {
      console.warn("vtabler: unknown theme '" + theme + "', using default theme.");
    }
    return builtin;
  }
  return theme;
}

// Records from Shiny messages come column-wise
function toRecords(data) {
  if (Array.isArray(data)) return data;
  return HTMLWidgets.dataframeToD3(data);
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

const proxyMethods = {
  update_data: function(table, x, args) {
    table.setRecords(toRecords(args.records));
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
        if (vtable) {
          vtable.release();
          vtable = null;
        }

        const options = Object.assign({}, x.specs);
        if (options.theme !== undefined) {
          options.theme = getTheme(options.theme);
          if (options.theme === undefined) delete options.theme;
        }

        config = {
          selectionField: x.selectionField,
          rowidField: x.rowidField,
          selectionType: null
        };
        if (typeof x.selectionField === "string") {
          const selCol = (options.columns || []).find((col) => col.field === x.selectionField);
          config.selectionType = selCol ? selCol.cellType : null;
        }

        vtable = new VTable.ListTable(el, options);
        const table = vtable;
        const EVENT_TYPE = VTable.ListTable.EVENT_TYPE;

        if (!HTMLWidgets.shinyMode) return;

        // Selection
        if (typeof config.selectionField === "string") {
          table.on(EVENT_TYPE.CHECKBOX_STATE_CHANGE, (args) => {
            if (args.field === config.selectionField) sendSelection();
          });
          table.on(EVENT_TYPE.RADIO_STATE_CHANGE, (args) => {
            if (args.field === config.selectionField) sendSelection();
          });
        }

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

      callProxy: function(method, args) {
        if (!vtable) return;
        const fun = proxyMethods[method];
        if (typeof fun !== "function") {
          console.warn("vtabler: unknown proxy method '" + method + "'.");
          return;
        }
        fun(vtable, config, args);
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
