// Context menu items

export const MENU_KEYS = {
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

export function menuItems(spec, header) {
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
