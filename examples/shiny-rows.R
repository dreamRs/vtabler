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
