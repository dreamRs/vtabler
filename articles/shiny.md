# Using vtabler in Shiny

Display a table in an application with
[`vtableOutput()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
and
[`renderVtable()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md):

``` r

library(shiny)
library(vtabler)

ui <- fluidPage(
  vtableOutput("table", height = "400px"),
  verbatimTextOutput("selected")
)

server <- function(input, output, session) {
  output$table <- renderVtable({
    vtable(palmerpenguins::penguins, selection = "checkbox")
  })
  output$selected <- renderPrint({
    palmerpenguins::penguins[input$table_selection, ]
  })
}

shinyApp(ui, server)
```

## Inputs sent by the table

A table with the output ID `table` sends these inputs to the server:

| Input | Sent when | Content |
|----|----|----|
| `input$table_selection` | rows are selected (`selection`) | indices of rows |
| `input$table_click` | a cell is clicked | `row`, `field`, `value` |
| `input$table_icon_click` | a clickable icon is clicked | `row`, `field`, `name` |
| `input$table_edit` | values are edited, pasted, filled, undone | `row`, `field`, `value`, `old` |
| `input$table_rows` | rows are inserted or deleted from the context menu | `action`, and `position` and `n`, or `rows` |
| `input$table_context_menu` | a custom item of the context menu is clicked | `key`, `row`, `field`, `value` |
| `input$table_sort` | the table is sorted | `field`, `order` |
| `input$table_filters` | a column filter is changed | a list by filtered variable |

Rows are always **indices in the original data**, even if the table is
sorted, filtered or grouped: use them directly to subset your data.

## Updating a table

When
[`renderVtable()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
depends on a reactive value, the table is rendered again each time it
changes: scroll position, sort and filters are lost. To change an
existing table, use a proxy:

``` r

proxy <- vtableProxy("table")

# Data
vtable_update_data(proxy, new_data)
vtable_update_cells(proxy, rows = 2, field = "hours", values = 10)
vtable_add_rows(proxy, new_rows)
vtable_delete_rows(proxy, rows = c(1, 3))

# State
vtable_sort(proxy, "hours", order = "desc")
vtable_filter(proxy, status = c("todo", "in progress"))
vtable_clear_column_filters(proxy)
vtable_select(proxy, rows = 1:3)
vtable_clear_selection(proxy)

# Others
vtable_update_theme(proxy, "dark")
vtable_undo(proxy)
vtable_export(proxy, format = "csv", filename = "tasks")
```

Functions return the proxy, so they can be chained:
`vtableProxy("table") |> vtable_clear_selection() |> vtable_sort("hours")`.

## Keeping data in sync

When the table can be modified, R and the browser each have their own
copy of the data. Three rules keep them identical:

1.  Store data in a reactive value, and use
    [`isolate()`](https://rdrr.io/pkg/shiny/man/isolate.html) in
    [`renderVtable()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md):
    the table is rendered once, then modified in place.
2.  Apply to your data what users do in the table:
    [`vtable_edit_data()`](https://dreamrs.github.io/vtabler/reference/vtable_edit_data.md)
    for `input$table_edit`, and
    [`vtable_rows_data()`](https://dreamrs.github.io/vtabler/reference/vtable_rows_data.md)
    for `input$table_rows`.
3.  When the server adds or deletes rows, make the same change in both:
    [`insert_rows()`](https://dreamrs.github.io/vtabler/reference/insert_rows.md)
    with
    [`vtable_add_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md),
    and a subset with
    [`vtable_delete_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md).
    Rows are numbered again after the change, like in a `data.frame`,
    and previous edits can no longer be undone.

## A complete application

This application manages a list of tasks: edit cells, add or delete
tasks, undo edits and export the table. Below the table, a summary is
computed from data in R.

![The application: a table of tasks with a delete button on each row,
and the total number of hours by status](shiny-app.png)

The application: a table of tasks with a delete button on each row, and
the total number of hours by status

``` r

library(shiny)
library(vtabler)

status <- c("todo", "in progress", "done")
trash <- '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>
</svg>'

ui <- fluidPage(
  tags$h2("Tasks"),
  actionButton("add", "Add a task"),
  actionButton("undo", "Undo"),
  actionButton("export", "Export to CSV"),
  tags$br(), tags$br(),
  vtableOutput("table", height = "300px"),
  tags$h4("Hours by status"),
  tableOutput("summary")
)

server <- function(input, output, session) {

  rv <- reactiveValues(
    data = data.frame(
      task = c("Import data", "Write report", "Fix a typo", "Send results"),
      status = factor(c("done", "in progress", "todo", "todo"), levels = status),
      hours = c(4, 12.5, 0.5, 2)
    )
  )

  # rendered once: isolate() prevents a new rendering after each change
  output$table <- renderVtable({
    vtable(
      isolate(rv$data),
      editable = TRUE,
      columns = vcolumns(
        task = vcol_props(title = "Task", width = 250),
        status = vcol_props(title = "Status"),
        hours = vcol_props(title = "Hours"),
        actions = vcol_actions(
          title = "",
          delete = icon_svg(trash, color = "#E03131", tooltip = "Delete this task")
        )
      )
    )
  })
  proxy <- vtableProxy("table")

  # edits, including undo
  observeEvent(input$table_edit, {
    rv$data <- vtable_edit_data(rv$data, input$table_edit)

    # a rule checked in R: correct the value in data and in the table
    too_long <- which(rv$data$hours > 40)
    if (length(too_long) > 0) {
      rv$data$hours[too_long] <- 40
      vtable_update_cells(proxy, rows = too_long, field = "hours", values = 40)
      showNotification("A task can not be longer than 40 hours.", type = "warning")
    }
  })

  # add and delete rows: the same change in R and in the table
  observeEvent(input$add, {
    new <- data.frame(task = "New task", status = factor("todo", levels = status), hours = 1)
    rv$data <- insert_rows(rv$data, new)
    vtable_add_rows(proxy, new)
  })
  observeEvent(input$table_icon_click, {
    row <- input$table_icon_click$row
    rv$data <- rv$data[-row, , drop = FALSE]
    vtable_delete_rows(proxy, row)
  })

  observeEvent(input$undo, vtable_undo(proxy))
  observeEvent(input$export, vtable_export(proxy, "csv", filename = "tasks"))

  output$summary <- renderTable({
    aggregate(hours ~ status, data = rv$data, FUN = sum)
  })
}

shinyApp(ui, server)
```

For checks that do not need R, `validate` in editors rejects a value
before it is sent, see the article [Editing
tables](https://dreamrs.github.io/vtabler/articles/editing.html).

## In modules

[`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md)
adds the namespace of the module, use the same ID as in
[`vtableOutput()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
without `ns()`:

``` r

tableUI <- function(id) {
  vtableOutput(NS(id)("table"))
}

tableServer <- function(id, data) {
  moduleServer(id, function(input, output, session) {
    output$table <- renderVtable(vtable(data, selection = "checkbox"))
    observeEvent(input$table_click, {
      vtable_select(vtableProxy("table"), input$table_click$row)
    })
  })
}
```

## Bootstrap themes and dark mode

With `theme = "bootstrap"`, the table uses the colors and the font of
the page, and follows dark mode:

``` r

library(bslib)

ui <- page_fillable(
  theme = bs_theme(preset = "minty"),
  input_dark_mode(),
  vtableOutput("table")
)

server <- function(input, output, session) {
  output$table <- renderVtable({
    vtable(palmerpenguins::penguins, theme = "bootstrap")
  })
}
```
