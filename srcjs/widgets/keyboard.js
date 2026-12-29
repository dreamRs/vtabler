// Spreadsheet-like keyboard

import { TextAreaEditor } from "@visactor/vtable-editors";
import { ExcelEditCellKeyboardPlugin } from "vtable-plugins-es/excel-edit-cell-keyboard";

// Spreadsheet-like keyboard, based on VTable's ExcelEditCellKeyboardPlugin (plugin lifecycle),
// with its own key handling because the original one:
// - never matches arrow keys (lower-cased key compared to "arrowLeft", ...),
// - validates text areas on Shift+Enter (new line in VTable's text area editor),
// - does not remove its keydown listener in release() (listeners pile up at each render).
const KEY_MOVES = {
  enter: [0, 1], tab: [1, 0],
  arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1]
};

class ExcelKeyboardPlugin extends ExcelEditCellKeyboardPlugin {
  bindEvent() {
    this.onKeyDown = (event) => this.handleKeyDown(event);
    document.addEventListener("keydown", this.onKeyDown, true);
  }
  release() {
    document.removeEventListener("keydown", this.onKeyDown, true);
  }
  tableHasFocus() {
    const table = this.table;
    const active = document.activeElement;
    if (active === table.getElement()) return true;
    const editors = table.editorManager.cacheLastSelectedCellEditor || {};
    return Object.values(editors).some((editor) => {
      return typeof editor.getInputElement === "function" && editor.getInputElement() === active;
    });
  }
  moveTo(col, row) {
    const table = this.table;
    col = Math.max(0, Math.min(table.colCount - 1, col));
    row = Math.max(table.columnHeaderLevelCount, Math.min(table.rowCount - 1, row));
    table.selectCell(col, row);
  }
  handleKeyDown(event) {
    const table = this.table;
    if (!table || !table.editorManager || event.isComposing) return;
    const manager = table.editorManager;
    const key = (event.key || "").toLowerCase();
    if (manager.editingEditor) {
      if (!(key in KEY_MOVES)) return;
      // Shift+Enter adds a new line in text areas
      if (key === "enter" && event.shiftKey && manager.editingEditor instanceof TextAreaEditor) return;
      // arrows validate only when editing was started by typing (otherwise they move the caret)
      if (key.indexOf("arrow") === 0 && manager.beginTriggerEditCellMode !== "keydown") return;
      const { col, row } = manager.editCell;
      manager.completeEdit();
      table.getElement().focus();
      if (!event.ctrlKey && !event.metaKey && !event.altKey) {
        let [dc, dr] = KEY_MOVES[key];
        // Shift+Enter / Shift+Tab move backwards, like in a spreadsheet
        if (event.shiftKey && (key === "enter" || key === "tab")) {
          dc = -dc;
          dr = -dr;
        }
        this.moveTo(col + dc, row + dr);
      }
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    if ((key === "delete" || key === "backspace") && this.tableHasFocus()) {
      const cells = table.getSelectedCellInfos();
      if (!cells || cells.length < 1) return;
      // only editable cells are cleared, values go through CHANGE_CELL_VALUE (sent as one edit)
      cells.forEach((cellsRow) => {
        cellsRow.forEach((cell) => table.changeCellValue(cell.col, cell.row, "", true));
      });
      event.stopPropagation();
      event.preventDefault();
    }
  }
}

// Before creating the table: add the plugin
export function prepareKeyboard(ctx, x, options) {
  ctx.excelKeyboard = null;
  if (!x.excelKeyboard) return;
  ctx.excelKeyboard = new ExcelKeyboardPlugin({
    // a new id at each render, so that updateOption() replaces (and releases) the plugin
    id: "vtabler-excel-keyboard-" + ctx.renders,
    deleteWorkOnEditableCell: true
  });
  options.plugins = (options.plugins || []).concat([ctx.excelKeyboard]);
}

// The plugin gets the table on INITIALIZED, not emitted again by updateOption()
export function attachKeyboard(ctx) {
  if (ctx.excelKeyboard) ctx.excelKeyboard.table = ctx.table;
}
