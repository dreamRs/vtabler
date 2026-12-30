if (interactive()) {

  library(shiny)
  library(vtabler)

  ui <- fluidPage(
    tags$h2("Context menu, undo and export"),
    tags$p("Right-click on a cell. Double-click to edit, Ctrl+Z / Ctrl+Y to undo / redo."),
    actionButton("excel", "Download Excel file"),
    vtableOutput("table", height = "300px"),
    verbatimTextOutput("data"),
    verbatimTextOutput("details")
  )

  server <- function(input, output, session) {

    rv <- reactiveValues(
      data = data.frame(
        task = c("Write code", "Write tests", "Write docs"),
        hours = c(12, 4.5, 2),
        due = as.Date(c("2025-01-10", "2025-01-20", "2025-02-01"))
      )
    )

    output$table <- renderVtable({
      vtable(
        isolate(rv$data),
        editable = TRUE,
        context_menu = vtable_context_menu(
          custom = c(details = "Show details"),
          filename = "tasks"
        )
      )
    })

    observeEvent(input$table_edit, {
      rv$data <- vtable_edit_data(rv$data, input$table_edit)
    })

    observeEvent(input$table_rows, {
      rv$data <- vtable_rows_data(rv$data, input$table_rows)
    })

    observeEvent(input$excel, {
      vtable_export(vtableProxy("table"), format = "xlsx", filename = "tasks")
    })

    output$data <- renderPrint(rv$data)
    output$details <- renderPrint(str(input$table_context_menu))
  }

  shinyApp(ui, server)

}
