// Column filters: open the popup from header icons, apply filters

import * as VTable from "@visactor/vtable";
import { FilterPopup, filterSpecs, setHeaderIcons, activeFilters, isFilterIcon } from "./filters";
import { applyFilters } from "./records";

// Before creating the table: icons in headers
export function prepareColumnFilters(ctx, x, options) {
  ctx.config.filterSpecs = null;
  ctx.config.columnFilterStates = {};
  ctx.filterPopup = null;
  if (!x.columnFilters) return;
  ctx.config.filterSpecs = filterSpecs(options.columns);
  setHeaderIcons(options.columns, ctx.config.filterSpecs, {});
  const popup = new FilterPopup(ctx.el, x.filterLabels);
  ctx.filterPopup = popup;
  ctx.onCleanup(() => popup.close());
}

export function attachColumnFilters(ctx) {
  const { table, config, filterPopup } = ctx;
  if (!filterPopup) return;
  const onFilterChange = (field, state) => {
    if (state === null) delete config.columnFilterStates[field];
    else config.columnFilterStates[field] = state;
    applyFilters(table, config);
    ctx.sendInput("filters", activeFilters(config.columnFilterStates));
    ctx.sendSelection();
  };
  ctx.listen(VTable.ListTable.EVENT_TYPE.ICON_CLICK, (args) => {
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
