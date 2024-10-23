
library(shiny)
library(vtabler)
pkgload::load_all()

ui <- fluidPage(
  tags$h2("VTable selection example"),
  vtableOutput("table1"),
  verbatimTextOutput("res1"),
  vtableOutput("table2"),
  verbatimTextOutput("res2")
)

server <- function(input, output, session) {

  output$table1 <- renderVtable({
    vtable(penguins, selection = "checkbox")
  })
  output$res1 <- renderPrint({
    input$table1_selection
  })

  output$table2 <- renderVtable({
    vtable(penguins, selection = "radio")
  })
  output$res2 <- renderPrint({
    input$table2_selection
  })

}

if (interactive())
  shinyApp(ui, server)
