# Apply edits to data

Update a `data.frame` with edits made in a table
(`input$<outputId>_edit`), converting values to the type of each column.
Values that can not be converted (e.g. an invalid date) are ignored with
a warning.

## Usage

``` r
vtable_edit_data(data, edit)
```

## Arguments

- data:

  The `data.frame` displayed in the table.

- edit:

  Value of `input$<outputId>_edit`: a list with `row` (index of rows in
  `data`), `field` (variables names), `value` (new values) and `old`
  (previous values).

## Value

`data` with new values.

## Examples

``` r
data <- data.frame(x = c(1, 2, 3), y = factor(c("a", "b", "a")))

# In Shiny, edit would be input$<outputId>_edit
edit <- list(row = c(1, 3), field = c("x", "y"), value = list("10", "b"))
vtable_edit_data(data, edit)
#>    x y
#> 1 10 a
#> 2  2 b
#> 3  3 b

if (interactive()) {

  library(shiny)
  library(vtabler)

  ui <- fluidPage(
    tags$h2("Edit a vtable"),
    vtableOutput("table", height = "300px"),
    tags$b("Last edits:"),
    verbatimTextOutput("edit"),
    tags$b("Data in R:"),
    verbatimTextOutput("data")
  )

  server <- function(input, output, session) {

    rv <- reactiveValues(
      data = data.frame(
        task = c("Write code", "Write tests", "Write docs"),
        status = factor(c("done", "in progress", "todo"), levels = c("todo", "in progress", "done")),
        hours = c(12, 4.5, NA),
        due = as.Date(c("2025-01-10", "2025-01-20", "2025-02-01"))
      )
    )

    output$table <- renderVtable({
      vtable(
        isolate(rv$data),
        editable = TRUE,
        columns = vcolumns(
          hours = vcol_props(
            editor = editor_input(validate = "value => value === null || value >= 0")
          )
        )
      )
    })

    observeEvent(input$table_edit, {
      rv$data <- vtable_edit_data(rv$data, input$table_edit)
    })

    output$edit <- renderPrint(str(input$table_edit))
    output$data <- renderPrint(str(rv$data))
  }

  shinyApp(ui, server)

}
```
