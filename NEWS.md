# vtabler 0.1.0

First release: create interactive tables with the JavaScript library [VTable](https://www.visactor.io/vtable) (version 1.26.9).

* `vtable()` creates a table from a `data.frame`: sorting, grouped rows, selection, frozen columns, options of VTable.
* `vcolumns()` and `vcol_props()` configure columns: title, width, style, conditional formatting, grouped headers.
* Formats: `format_number()`, `format_percent()`, `format_currency()` and `format_date()`.
* Cell types: `vcol_progressbar()`, `vcol_sparkline()`, `vcol_link()`, `vcol_image()` and `vcol_checkbox()`.
* Icons: `icon_svg()`, `icon_image()` and `icon_text()` in cells and headers, `vcol_actions()` for a column of buttons.
* Themes: `vtable_theme()` customizes a theme, or uses the Bootstrap theme of the page.
* Column filters in headers: `filter_range()`, `filter_values()`, `filter_text()` and `filter_date()`.
* Editing: `editor_input()`, `editor_textarea()`, `editor_list()` and `editor_date()`, with validation, copy and paste, fill handle, undo and redo.
* `vtable_context_menu()`: a menu to copy, insert or delete rows, and export data as CSV or Excel files.
* Shiny: actions of the user are available as inputs, and `vtableProxy()` updates a table without rendering it again.
