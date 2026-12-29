// Icons in cells and headers: images depending on the row, clicks sent to R

import * as VTable from "@visactor/vtable";
import { flattenColumns } from "./columns";
import { isFilterIcon } from "./filters";

// VTable replaces properties of icons equal to the name of a variable by its value: names
// have a prefix in the table, so that an icon can have the name of a variable
const PREFIX = "vtabler:";

const isIconR = (icon) => !!icon && typeof icon === "object" && icon.vtabler_clickable !== undefined;

// Icons of a cell: none in title rows of groups, and in cells without image
function cellIcons(icons) {
  return (args) => {
    const record = args.table.getRecordByCell(args.col, args.row);
    if (!record || record.vtableMerge) return [];
    return icons
      .map((icon) => {
        if (!isIconR(icon)) return icon;
        // same for texts, an invisible character is enough
        if (icon.content in record) return Object.assign({}, icon, { content: icon.content + "\u200b" });
        if (icon.vtabler_src === undefined) return icon;
        const src = record[icon.vtabler_src];
        return src ? Object.assign({}, icon, { src: src }) : null;
      })
      .filter((icon) => icon !== null);
  };
}

let measureCtx = null;

// Texts have the font of the table, and the size needed by VTable to place them
function prepareText(icon, theme) {
  const style = Object.assign({ fontFamily: theme.fontFamily || "Arial,sans-serif" }, icon.style);
  measureCtx = measureCtx || document.createElement("canvas").getContext("2d");
  measureCtx.font = (style.fontWeight || "normal") + " " + style.fontSize + "px " + style.fontFamily;
  const width = Math.ceil(measureCtx.measureText(icon.content).width);
  return Object.assign({ width: width, height: Math.ceil(style.fontSize * 1.2) }, icon, { style: style });
}

// Before creating the table: icons created in R
export function prepareIcons(ctx, options) {
  // icons not clickable, by variable
  ctx.config.passiveIcons = {};
  const theme = (options.theme && options.theme.bodyStyle) || {};
  flattenColumns(options.columns).forEach((col) => {
    const passive = new Set();
    [["icon", "cell:"], ["headerIcon", "header:"]].forEach(([prop, prefix]) => {
      if (!Array.isArray(col[prop])) return;
      col[prop] = col[prop].map((icon) => {
        if (!isIconR(icon)) return icon;
        if (!icon.vtabler_clickable) passive.add(prefix + icon.name);
        icon = Object.assign({}, icon, { name: PREFIX + icon.name });
        return icon.type === "text" ? prepareText(icon, theme) : icon;
      });
    });
    ctx.config.passiveIcons[col.field] = passive;
    if (Array.isArray(col.icon) && col.icon.some(isIconR)) col.icon = cellIcons(col.icon);
  });
}

export function attachIcons(ctx) {
  const { table, config } = ctx;
  ctx.listen(VTable.ListTable.EVENT_TYPE.ICON_CLICK, (args) => {
    // icons of VTable (sort, tree, ...) have a function
    if (!args.name || args.funcType || isFilterIcon(args.name)) return;
    const name = args.name.startsWith(PREFIX) ? args.name.slice(PREFIX.length) : args.name;
    const isHeader = args.row < table.columnHeaderLevelCount;
    const field = table.getHeaderField(args.col, args.row);
    const passive = config.passiveIcons[field];
    if (passive && passive.has((isHeader ? "header:" : "cell:") + name)) return;
    const record = isHeader ? null : table.getRecordByCell(args.col, args.row);
    if (!isHeader && (!record || record[config.rowidField] === undefined)) return;
    // edits not sent yet were made before the click
    ctx.flushEdits();
    ctx.sendInput("icon_click", {
      row: record ? record[config.rowidField] : null,
      field: field,
      name: name
    });
  });
}
