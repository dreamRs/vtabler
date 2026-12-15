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

// Indices (1-based, in original data) of selected rows
function getCheckboxSelection(table, field) {
  const state = table.getCheckboxState(field) || [];
  const indices = [];
  state.forEach((checked, index) => {
    if (checked === true) indices.push(index + 1);
  });
  return indices;
}

function getRadioSelection(table, field) {
  const index = table.getRadioState(field);
  return typeof index === "number" ? index + 1 : null;
}

HTMLWidgets.widget({

  name: "vtable",

  type: "output",

  factory: function(el, width, height) {

    let vtable;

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

        vtable = new VTable.ListTable(el, options);

        // Selection events
        const field = x.selectionField;
        if (HTMLWidgets.shinyMode && typeof field === "string") {
          const table = vtable;
          const sendSelection = (value) => {
            Shiny.setInputValue(el.id + "_selection", value, { priority: "event" });
          };
          table.on(VTable.ListTable.EVENT_TYPE.CHECKBOX_STATE_CHANGE, (args) => {
            if (args.field === field) {
              sendSelection(getCheckboxSelection(table, field));
            }
          });
          table.on(VTable.ListTable.EVENT_TYPE.RADIO_STATE_CHANGE, (args) => {
            if (args.field === field) {
              sendSelection(getRadioSelection(table, field));
            }
          });
        }
      },

      resize: function(width, height) {
        if (vtable) {
          vtable.resize();
        }
      },

      getWidget: function() {
        return vtable;
      }

    };
  }
});
