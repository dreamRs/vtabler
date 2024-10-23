
#' @title Create interactive tables with VTable
#'
#' @description
#' VTable is a table component library, see more about it here : [https://www.visactor.io/vtable](https://www.visactor.io/vtable).
#'
#' @param data Can be a `data.frame` if function used with other layers functions or a list of parameters for configuring a chart.
#' @param mapping Default list of aesthetic mappings to use for chart, only used if `data` is a `data.frame`.
#' @param ... Additional parameters.
#'
#' @inheritParams htmlwidgets::createWidget
#'
#' @note
#' This function allow you to use JavaScript function `VTable` directly,
#'  see [https://visactor.io/vtable/option/ListTable](https://visactor.io/vtable/option/ListTable) for how to specify options.
#'
#' @return A [vtable()] `htmlwidget` object.
#'
#' @importFrom htmlwidgets createWidget sizingPolicy
#'
#' @export
vtable <- function(..., width = NULL, height = NULL, elementId = NULL) {
  x <- list(specs = list(...))
  createWidget(
    name = "vtable",
    x = x,
    width = width,
    height = height,
    package = "vtabler",
    elementId = elementId,
    sizingPolicy = sizingPolicy(
      defaultWidth = "100%",
      defaultHeight = "100%",
      viewer.defaultHeight = "100%",
      viewer.defaultWidth = "100%",
      knitr.figure = FALSE,
      knitr.defaultWidth = "100%",
      knitr.defaultHeight = "400px",
      browser.fill = TRUE,
      viewer.suppress = FALSE,
      browser.external = TRUE,
      padding = 0
    )
  )
}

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
#' @importFrom htmlwidgets shinyWidgetOutput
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
