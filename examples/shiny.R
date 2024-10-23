
library(shiny)
library(vtabler)

ui <- fluidPage(
  tags$h2("VTable example"),
  vtableOutput("table")
)

server <- function(input, output, session) {

  output$table <- renderVtable({
    vtable(penguins)
  })

}

if (interactive())
  shinyApp(ui, server)
