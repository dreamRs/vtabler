// What features of a table (selection, editing, menu, ...) share

import { getSelection } from "./selection";

// - table: VTable instance, kept when the table is rendered again
// - config: state of the current rendering, replaced at each render
// - renders: number of renders
// - flushEdits(), applyHistory(): set by attachEditing()
export function createContext(el) {
  // ids of event listeners and other functions to call before the next render
  let listeners = [];
  let cleanups = [];

  const ctx = {
    el: el,
    table: null,
    config: {},
    renders: 0,
    flushEdits: () => {},
    applyHistory: () => false,

    // Listen to an event of the table, until the next render
    listen: (type, callback) => {
      listeners.push(ctx.table.on(type, callback));
    },
    onCleanup: (fun) => {
      cleanups.push(fun);
    },
    // Undo everything done by the previous render
    cleanup: () => {
      cleanups.forEach((fun) => fun());
      cleanups = [];
      listeners.forEach((id) => ctx.table.off(id));
      listeners = [];
    },

    sendInput: (name, value) => {
      if (HTMLWidgets.shinyMode) {
        Shiny.setInputValue(el.id + "_" + name, value, { priority: "event" });
      }
    },
    // Without "event" priority, so that Shiny ignores values that did not change
    // (otherwise a table rendered from its own inputs would be rendered in a loop)
    resetInput: (name) => {
      if (HTMLWidgets.shinyMode) Shiny.setInputValue(el.id + "_" + name, null);
    },
    sendSelection: () => {
      if (ctx.table && typeof ctx.config.selectionField === "string") {
        ctx.sendInput("selection", getSelection(ctx.table, ctx.config));
      }
    }
  };
  return ctx;
}
