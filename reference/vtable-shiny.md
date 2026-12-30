# Shiny bindings for vtable

Output and render functions for using vtable within Shiny applications
and interactive Rmd documents.

## Usage

``` r
vtableOutput(outputId, width = "100%", height = "400px")

renderVtable(expr, env = parent.frame(), quoted = FALSE)
```

## Arguments

- outputId:

  output variable to read from

- width, height:

  Must be a valid CSS unit (like `"100%"`, `"400px"`, `"auto"`) or a
  number, which will be coerced to a string and have `"px"` appended.

- expr:

  An expression that generates an HTML widget (or a
  [promise](https://rstudio.github.io/promises/) of an HTML widget).

- env:

  The environment in which to evaluate `expr`.

- quoted:

  Is `expr` a quoted expression (with
  [`quote()`](https://rdrr.io/r/base/substitute.html))? This is useful
  if you want to save an expression in a variable.

## Value

`vtableOutput()` returns an output to use in the interface of the
application, and `renderVtable()` a render function to assign to this
output in the server.

## Inputs

A table with output ID `table` sends the following inputs to the server:

- `input$table_selection`: indices of selected rows in the original
  data, if `selection` is used in
  [`vtable()`](https://dreamrs.github.io/vtabler/reference/vtable.md)
  (`NULL` when no row is selected).

- `input$table_click`: a list with the clicked row (`row`, index in the
  original data), variable (`field`) and `value`. Only clicks on body
  cells are reported.

- `input$table_icon_click`: a list with the `name` of the clicked icon,
  its `row` and variable (`field`), for clickable icons, see
  [`icon_svg()`](https://dreamrs.github.io/vtabler/reference/icons.md)
  and
  [`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md).

- `input$table_edit`: edits made in the table, a list with `row` (index
  of rows in the original data), `field`, `value` (new values) and `old`
  (previous values). Several cells can be sent at once (paste, fill
  handle). Clicks on checkboxes of a
  [`vcol_checkbox()`](https://dreamrs.github.io/vtabler/reference/vcol_checkbox.md)
  column are sent as edits too. See
  [`vtable_edit_data()`](https://dreamrs.github.io/vtabler/reference/vtable_edit_data.md)
  to apply them to your data.

- `input$table_rows`: rows inserted or deleted from the context menu,
  see
  [`vtable_rows_data()`](https://dreamrs.github.io/vtabler/reference/vtable_rows_data.md).

- `input$table_context_menu`: clicks on custom items of the context
  menu, see
  [`vtable_context_menu()`](https://dreamrs.github.io/vtabler/reference/vtable_context_menu.md).

- `input$table_filters`: active column filters (see
  [column-filters](https://dreamrs.github.io/vtabler/reference/column-filters.md)),
  a named list with, for each filtered variable, its `type` and
  `min`/`max`, `values` or `text`, and whether missing values are kept
  (`na`).

- `input$table_sort`: current sort state, a list with `field` and
  `order` (character vectors, several values if the table is sorted on
  multiple columns), `NULL` when the table is not sorted.

To modify a table without re-rendering it, see
[`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md).
