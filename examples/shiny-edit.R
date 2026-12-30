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
