
library(shiny)
library(vtabler)

ui <- fluidPage(
  tags$h2("VTable example"),
  radioButtons(
    inputId = "data",
    label = "Select data:",
    choices = c("penguins", "mpg"),
    inline = TRUE
  ),
  vtableOutput("table")
)

server <- function(input, output, session) {

  output$table <- renderVtable({
    data <- switch(
      input$data,
      "penguins" = palmerpenguins::penguins,
      "mpg" = ggplot2::mpg
    )
    vtable(data)
  })

}

if (interactive())
  shinyApp(ui, server)
