# Add or delete rows in a vtable

Add rows to a table, or delete some rows, without re-rendering it.
Sorting, filters and selection are kept. Row indices used by the table
(in `input$<outputId>_selection`, `input$<outputId>_edit`,
`input$<outputId>_click`, ...) stay equal to row indices in your data,
provided you make the same change to the data in R (see examples): after
adding rows at `position`, the following rows are shifted, and after
deleting rows, the following rows move up.

## Usage

``` r
vtable_add_rows(proxy, data, position = NULL)

vtable_delete_rows(proxy, rows)
```

## Arguments

- proxy:

  A proxy created with
  [`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md).

- data:

  A `data.frame` with the same variables as the data in the table.

- position:

  Index of the first new row in the data. If `NULL` (default), rows are
  added at the end.

- rows:

  Indices of rows to delete.

## Value

The `proxy` object, invisibly.

## See also

Other vtable proxy:
[`vtable_clear_column_filters()`](https://dreamrs.github.io/vtabler/reference/vtable_clear_column_filters.md),
[`vtable_export()`](https://dreamrs.github.io/vtabler/reference/vtable_export.md),
[`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md),
[`vtable_select()`](https://dreamrs.github.io/vtabler/reference/vtable_select.md),
[`vtable_sort()`](https://dreamrs.github.io/vtabler/reference/vtable_sort.md),
[`vtable_undo()`](https://dreamrs.github.io/vtabler/reference/vtable_undo.md),
[`vtable_update_cells()`](https://dreamrs.github.io/vtabler/reference/vtable_update_cells.md),
[`vtable_update_data()`](https://dreamrs.github.io/vtabler/reference/vtable_update_data.md),
[`vtable_update_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_update_theme.md)

## Examples

``` r
if (interactive()) {

  library(shiny)
  library(vtabler)

  ui <- fluidPage(
    tags$h2("Add and delete rows"),
    actionButton("add", "Add a row at the end"),
    actionButton("insert", "Insert a row at position 2"),
    actionButton("delete", "Delete selected rows"),
    vtableOutput("table", height = "300px"),
    verbatimTextOutput("data")
  )

  server <- function(input, output, session) {

    rv <- reactiveValues(
      data = data.frame(task = c("Code", "Tests", "Docs"), hours = c(12, 4.5, 2))
    )

    output$table <- renderVtable({
      vtable(isolate(rv$data), editable = TRUE, selection = "checkbox")
    })

    observeEvent(input$add, {
      new <- data.frame(task = "New task", hours = 0)
      rv$data <- insert_rows(rv$data, new)
      vtable_add_rows(vtableProxy("table"), new)
    })

    observeEvent(input$insert, {
      new <- data.frame(task = "Inserted", hours = 1)
      rv$data <- insert_rows(rv$data, new, position = 2)
      vtable_add_rows(vtableProxy("table"), new, position = 2)
    })

    observeEvent(input$delete, {
      req(input$table_selection)
      data <- rv$data[-input$table_selection, , drop = FALSE]
      rownames(data) <- NULL
      rv$data <- data
      vtable_delete_rows(vtableProxy("table"), input$table_selection)
    })

    observeEvent(input$table_edit, {
      rv$data <- vtable_edit_data(rv$data, input$table_edit)
    })

    output$data <- renderPrint(rv$data)
  }

  shinyApp(ui, server)

}
```
