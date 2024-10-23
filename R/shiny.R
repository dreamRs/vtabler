
#' Shiny bindings for vtable
#'
#' Output and render functions for using vtable within Shiny
#' applications and interactive Rmd documents.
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

