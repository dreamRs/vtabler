
#' Shiny bindings for vtable
#'
#' Output and render functions for using vtable within Shiny
#' applications and interactive Rmd documents.
#'
#' @section Inputs:
#' A table with output ID `table` sends the following inputs to the server:
#'  * `input$table_selection`: indices of selected rows in the original data,
#'    if `selection` is used in [vtable()] (`NULL` when no row is selected).
#'  * `input$table_click`: a list with the clicked row (`row`, index in the original data),
#'    variable (`field`) and `value`. Only clicks on body cells are reported.
#'  * `input$table_sort`: current sort state, a list with `field` and `order`
#'    (character vectors, several values if the table is sorted on multiple columns),
#'    `NULL` when the table is not sorted.
#'
#' To modify a table without re-rendering it, see [vtableProxy()].
#'
#' @inheritParams htmlwidgets::shinyWidgetOutput
#' @inheritParams htmlwidgets::shinyRenderWidget
#'
#' @name vtable-shiny
#'
#' @importFrom htmlwidgets shinyWidgetOutput shinyRenderWidget
#'
#' @export
vtableOutput <- function(outputId, width = "100%", height = "400px"){
  shinyWidgetOutput(outputId, "vtable", width, height, package = "vtabler")
}

#' @rdname vtable-shiny
#' @export
renderVtable <- function(expr, env = parent.frame(), quoted = FALSE) {
  if (!quoted) { expr <- substitute(expr) } # force quoted
  shinyRenderWidget(expr, vtableOutput, env, quoted = TRUE)
}

