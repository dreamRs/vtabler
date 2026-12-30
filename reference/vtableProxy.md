# Proxy for updating a vtable in Shiny

Create a proxy object to modify an existing table rendered with
[`renderVtable()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
without re-rendering it entirely.

## Usage

``` r
vtableProxy(shinyId, session = shiny::getDefaultReactiveDomain())
```

## Arguments

- shinyId:

  Single-element character vector indicating the output ID of the table
  to modify (if invoked from a Shiny module, the namespace will be added
  automatically).

- session:

  The Shiny session object to which the table belongs; usually the
  default value will suffice.

## Value

A `vtable_proxy` object, to be used with
[`vtable_update_data()`](https://dreamrs.github.io/vtabler/reference/vtable_update_data.md),
[`vtable_sort()`](https://dreamrs.github.io/vtabler/reference/vtable_sort.md),
[`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md),
[`vtable_select()`](https://dreamrs.github.io/vtabler/reference/vtable_select.md)
and
[`vtable_clear_selection()`](https://dreamrs.github.io/vtabler/reference/vtable_select.md).

## See also

[vtable-shiny](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
for inputs sent by the table.

## Examples

``` r
if (interactive()) {

  library(shiny)
  library(vtabler)
  library(palmerpenguins)

  ui <- fluidPage(
    tags$h2("vtable proxy example"),
    fluidRow(
      column(
        width = 4,
        checkboxGroupInput(
          inputId = "species",
          label = "Filter species:",
          choices = c("Adelie", "Chinstrap", "Gentoo"),
          selected = c("Adelie", "Chinstrap", "Gentoo")
        ),
        radioButtons(
          inputId = "sort",
          label = "Sort by bill length:",
          choices = c("none", "asc", "desc"),
          inline = TRUE
        ),
        actionButton("select", "Select rows 1 to 5"),
        actionButton("clear", "Clear selection"),
        actionButton("update", "New data (sample)")
      ),
      column(
        width = 8,
        vtableOutput("table"),
        verbatimTextOutput("inputs")
      )
    )
  )

  server <- function(input, output, session) {

    output$table <- renderVtable({
      vtable(penguins, selection = "checkbox")
    })

    observeEvent(input$species, {
      vtable_filter(vtableProxy("table"), species = input$species)
    }, ignoreNULL = FALSE, ignoreInit = TRUE)

    observeEvent(input$sort, {
      if (input$sort == "none") {
        vtable_sort(vtableProxy("table"), NULL)
      } else {
        vtable_sort(vtableProxy("table"), "bill_length_mm", input$sort)
      }
    }, ignoreInit = TRUE)

    observeEvent(input$select, {
      vtable_select(vtableProxy("table"), 1:5)
    })

    observeEvent(input$clear, {
      vtable_clear_selection(vtableProxy("table"))
    })

    observeEvent(input$update, {
      vtable_update_data(vtableProxy("table"), penguins[sample(nrow(penguins), 50), ])
    })

    output$inputs <- renderPrint({
      str(list(
        selection = input$table_selection,
        click = input$table_click,
        sort = input$table_sort
      ))
    })
  }

  shinyApp(ui, server)

}
```
