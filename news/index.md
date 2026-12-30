# Changelog

## vtabler 0.1.0

First release: create interactive tables with the JavaScript library
[VTable](https://www.visactor.io/vtable) (version 1.26.9).

- [`vtable()`](https://dreamrs.github.io/vtabler/reference/vtable.md)
  creates a table from a `data.frame`: sorting, grouped rows, selection,
  frozen columns, options of VTable.
- [`vcolumns()`](https://dreamrs.github.io/vtabler/reference/vcolumns.md)
  and
  [`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md)
  configure columns: title, width, style, conditional formatting,
  grouped headers.
- Formats:
  [`format_number()`](https://dreamrs.github.io/vtabler/reference/format-values.md),
  [`format_percent()`](https://dreamrs.github.io/vtabler/reference/format-values.md),
  [`format_currency()`](https://dreamrs.github.io/vtabler/reference/format-values.md)
  and
  [`format_date()`](https://dreamrs.github.io/vtabler/reference/format-values.md).
- Cell types:
  [`vcol_progressbar()`](https://dreamrs.github.io/vtabler/reference/vcol_progressbar.md),
  [`vcol_sparkline()`](https://dreamrs.github.io/vtabler/reference/vcol_sparkline.md),
  [`vcol_link()`](https://dreamrs.github.io/vtabler/reference/vcol_link.md),
  [`vcol_image()`](https://dreamrs.github.io/vtabler/reference/vcol_image.md)
  and
  [`vcol_checkbox()`](https://dreamrs.github.io/vtabler/reference/vcol_checkbox.md).
- Icons:
  [`icon_svg()`](https://dreamrs.github.io/vtabler/reference/icons.md),
  [`icon_image()`](https://dreamrs.github.io/vtabler/reference/icons.md)
  and
  [`icon_text()`](https://dreamrs.github.io/vtabler/reference/icons.md)
  in cells and headers,
  [`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md)
  for a column of buttons.
- Themes:
  [`vtable_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_theme.md)
  customizes a theme, or uses the Bootstrap theme of the page.
- Column filters in headers:
  [`filter_range()`](https://dreamrs.github.io/vtabler/reference/column-filters.md),
  [`filter_values()`](https://dreamrs.github.io/vtabler/reference/column-filters.md),
  [`filter_text()`](https://dreamrs.github.io/vtabler/reference/column-filters.md)
  and
  [`filter_date()`](https://dreamrs.github.io/vtabler/reference/column-filters.md).
- Editing:
  [`editor_input()`](https://dreamrs.github.io/vtabler/reference/editors.md),
  [`editor_textarea()`](https://dreamrs.github.io/vtabler/reference/editors.md),
  [`editor_list()`](https://dreamrs.github.io/vtabler/reference/editors.md)
  and
  [`editor_date()`](https://dreamrs.github.io/vtabler/reference/editors.md),
  with validation, copy and paste, fill handle, undo and redo.
- [`vtable_context_menu()`](https://dreamrs.github.io/vtabler/reference/vtable_context_menu.md):
  a menu to copy, insert or delete rows, and export data as CSV or Excel
  files.
- Shiny: actions of the user are available as inputs, and
  [`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md)
  updates a table without rendering it again.
