# Editing tables

``` r

library(vtabler)
```

Examples use this table:

``` r

tasks <- data.frame(
  task = c("Import data", "Write report", "Fix a typo", "Send results"),
  status = factor(c("done", "in progress", "todo", "todo"), levels = c("todo", "in progress", "done")),
  hours = c(4, 12.5, 0.5, NA),
  due = as.Date("2025-01-10") + c(0, 14, 15, 30),
  urgent = c(FALSE, TRUE, FALSE, FALSE)
)
```

## Editors

Make all columns editable with `editable = TRUE`. Double-click a cell to
edit it, then press Enter. The editor depends on the type of the column:
a text input for numbers and texts, a drop-down list for factors and
logicals, a date picker for dates:

``` r

vtable(tasks, editable = TRUE, height = 210)
```

Use `editor` in
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md)
to make only some columns editable, or to choose the editor:
[`editor_input()`](https://dreamrs.github.io/vtabler/reference/editors.md),
[`editor_textarea()`](https://dreamrs.github.io/vtabler/reference/editors.md)
for long texts,
[`editor_list()`](https://dreamrs.github.io/vtabler/reference/editors.md)
with the possible values, or
[`editor_date()`](https://dreamrs.github.io/vtabler/reference/editors.md).
With `edit_trigger = "click"`, a single click starts editing. Logicals
can also be displayed as checkboxes with
[`vcol_checkbox()`](https://dreamrs.github.io/vtabler/reference/vcol_checkbox.md),
which are changed with a click:

``` r

vtable(
  tasks,
  columns = vcolumns(
    task = vcol_props(editor = editor_textarea()),
    status = vcol_props(editor = editor_list(c("todo", "in progress", "done"))),
    urgent = vcol_checkbox()
  ),
  edit_trigger = "click",
  height = 210
)
```

## Validating values

Values are converted to the type of the column: a text entered in a
numeric column is rejected, and the previous value is restored. Add your
own rules with `validate`, a JavaScript function returning `true` to
accept the new value. It receives the new value, the previous one and
the whole row:

``` r

vtable(
  tasks,
  columns = vcolumns(
    hours = vcol_props(
      editor = editor_input(validate = "value => value === null || (value >= 0 && value <= 40)")
    ),
    status = vcol_props(
      # a task without hours can not be done
      editor = editor_list(validate = "(value, old, row) => value !== 'done' || row.hours !== null")
    )
  ),
  height = 210
)
```

## Like in a spreadsheet

Values can be copied and pasted with `Ctrl+C` and `Ctrl+V`, including
from or to a spreadsheet. Two options go further:

- `fill_handle = TRUE` displays a handle on selected cells, drag it to
  copy their values to adjacent cells,
- `excel_keyboard = TRUE` changes the keyboard: start typing on a
  selected cell to edit it, press `Enter`, `Tab` or an arrow key to
  validate and move to the next cell (`Shift+Enter` and `Shift+Tab` move
  backwards), and `Delete` or `Backspace` to clear selected cells.

``` r

vtable(tasks, editable = TRUE, fill_handle = TRUE, excel_keyboard = TRUE, height = 210)
```

Pasted and filled values are converted and validated like typed values,
and only editable cells are changed.

`Ctrl+Z` and `Ctrl+Y` undo and redo edits, disable it with
`undo = FALSE`.

## Context menu and export

[`vtable_context_menu()`](https://dreamrs.github.io/vtabler/reference/vtable_context_menu.md)
adds a menu displayed with a right click, to copy and paste, insert or
delete rows, undo or redo, and export data as a CSV or an Excel file.
Exported data are those displayed, sorted and filtered:

``` r

vtable(
  tasks,
  editable = TRUE,
  context_menu = vtable_context_menu(filename = "tasks"),
  height = 210
)
```

Choose the items and their labels, the menu can also be used in a table
that is not editable:

``` r

vtable(
  tasks,
  context_menu = vtable_context_menu(
    items = c("copy", "---", "export_csv"),
    labels = c(copy = "Copier", export_csv = "Exporter en CSV")
  ),
  height = 210
)
```

## In Shiny

Edits are sent to `input$<outputId>_edit`, and
[`vtable_edit_data()`](https://dreamrs.github.io/vtabler/reference/vtable_edit_data.md)
applies them to your data:

``` r

server <- function(input, output, session) {
  rv <- reactiveValues(data = tasks)

  output$table <- renderVtable({
    # isolate() to not render the table again after each edit
    vtable(isolate(rv$data), editable = TRUE)
  })

  observeEvent(input$table_edit, {
    rv$data <- vtable_edit_data(rv$data, input$table_edit)
  })
}
```

Rows inserted or deleted from the context menu are sent to
`input$<outputId>_rows`. The article [Using vtabler in
Shiny](https://dreamrs.github.io/vtabler/articles/shiny.html) shows a
complete application, with rows added and deleted, and edits checked in
R.
