# Editing tables

``` r

library(vtabler)
library(palmerpenguins)
#> 
#> Attaching package: 'palmerpenguins'
#> The following objects are masked from 'package:datasets':
#> 
#>     penguins, penguins_raw
```

Make all columns editable with `editable = TRUE`: the editor depends on
the type of each column (text input, date picker, drop-down list for
factors and logicals). Double-click a cell to edit it, then press Enter:

``` r

vtable(penguins, editable = TRUE)
```

Or choose editors for some columns only, with an optional validation
function written in JavaScript:

``` r

vtable(
  penguins,
  columns = vcolumns(
    species = vcol_props(editor = editor_list()),
    bill_length_mm = vcol_props(editor = editor_input(validate = "value => value > 0"))
  ),
  edit_trigger = "click"
)
```

Edited values are converted to the type of the column, and invalid
values (text in a numeric column, a value rejected by `validate`) are
discarded.

In Shiny, edits are sent to `input$<outputId>_edit`. Use
[`vtable_edit_data()`](https://dreamrs.github.io/vtabler/reference/vtable_edit_data.md)
to apply them to your data:

``` r

server <- function(input, output, session) {
  rv <- reactiveValues(data = penguins)
  output$table <- renderVtable({
    vtable(isolate(rv$data), editable = TRUE)
  })
  observeEvent(input$table_edit, {
    rv$data <- vtable_edit_data(rv$data, input$table_edit)
  })
}
```

To change values from the server (for example to revert an edit rejected
by a check in R), use
[`vtable_update_cells()`](https://dreamrs.github.io/vtabler/reference/vtable_update_cells.md)
with a proxy.

Values can also be pasted with `Ctrl+V` (for example from a
spreadsheet), and with `fill_handle = TRUE` a handle on the selection
copies values to adjacent cells. Pasted and filled values are converted
and validated like typed values.

With `excel_keyboard = TRUE`, the keyboard works like in a spreadsheet:
start typing on a selected cell to edit it, press `Enter`, `Tab` or an
arrow key to validate and move to the next cell (`Shift+Enter` and
`Shift+Tab` move backwards), and `Delete` or `Backspace` to clear the
selected cells (only editable cells are cleared, and the change can be
undone with `Ctrl+Z`):

``` r

vtable(penguins, editable = TRUE, excel_keyboard = TRUE)
```

## Adding and deleting rows

In Shiny, add or delete rows with
[`vtable_add_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md)
and
[`vtable_delete_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md),
and make the same change to your data with
[`insert_rows()`](https://dreamrs.github.io/vtabler/reference/insert_rows.md)
or by subsetting: row indices used by the table (selection, edits,
clicks) then stay aligned with your data.

``` r

observeEvent(input$add, {
  new <- data.frame(task = "New task", hours = 0)
  rv$data <- insert_rows(rv$data, new)
  vtable_add_rows(vtableProxy("table"), new)
})
observeEvent(input$delete, {
  rv$data <- rv$data[-input$table_selection, , drop = FALSE]
  vtable_delete_rows(vtableProxy("table"), input$table_selection)
})
```

## Undo, context menu and export

In editable tables, `Ctrl+Z` and `Ctrl+Y` undo and redo edits
(`undo = TRUE`, default). A menu displayed with a right click can be
added with
[`vtable_context_menu()`](https://dreamrs.github.io/vtabler/reference/vtable_context_menu.md),
with items to copy and paste, insert or delete rows, undo or redo, and
export data displayed as a CSV or an Excel file:

``` r

vtable(
  penguins,
  editable = TRUE,
  context_menu = vtable_context_menu(
    labels = c(copy = "Copier", paste = "Coller"),
    filename = "penguins"
  )
)
```

In Shiny, rows inserted or deleted from the menu are sent to
`input$<outputId>_rows` (apply them to your data with
[`vtable_rows_data()`](https://dreamrs.github.io/vtabler/reference/vtable_rows_data.md)),
clicks on custom items to `input$<outputId>_context_menu`, and
[`vtable_export()`](https://dreamrs.github.io/vtabler/reference/vtable_export.md),
[`vtable_undo()`](https://dreamrs.github.io/vtabler/reference/vtable_undo.md)
and
[`vtable_redo()`](https://dreamrs.github.io/vtabler/reference/vtable_undo.md)
can be used with a proxy.
