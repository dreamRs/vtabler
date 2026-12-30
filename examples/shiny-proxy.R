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
