
#' @title Create interactive tables with VTable
#'
#' @description
#' VTable is a table component library, see more about it here : [https://www.visactor.io/vtable](https://www.visactor.io/vtable).
#'
#' @param data A `data.frame` to be represented in the table.
#' @param columns Default columns configuration list for `data`.
#' @param sort Enable columns sorting.
#' @param showHeader Whether to display the table header.
#' @param transpose Whether to transpose, default is false.
#' @param frozenColCount The number of frozen columns.
#' @param frozenRowCount The number of frozen columns(including the header).
#' @param rightFrozenColCount Freeze Columns Right.
#' @param autoWrapText Whether to automatically wrap text.
#' @param autoFillWidth The configuration item autoFillWidth is used to control whether to automatically fill the container width.
#'  Different from the effect of adaptive adaptive container of width mode widthMode, autoFillWidth controls that only when the number of columns is small,
#'  the table can automatically fill the width of the container, but when the number of columns exceeds the container, according to the actual situation
#'  A scroll bar can appear to set the column width.
#' @param autoFillHeight The configuration item autoFillHeight is used to control whether to automatically fill the container height.
#'  Different from the effect of adaptive adaptive container of height mode heightMode, autoFillHeight controls that only when the number of rows is small,
#'  the table can automatically fill the height of the container, but when the number of rows exceeds the container, according to the actual situation
#'  A scroll bar can appear to set the row height.
#'  @param ... Additional parameters.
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
vtable <- function(data,
                   columns = NULL,
                   sort = TRUE,
                   showHeader = TRUE,
                   transpose = FALSE,
                   frozenColCount = 0,
                   frozenRowCount = 0,
                   rightFrozenColCount = 0,
                   autoWrapText = FALSE,
                   autoFillWidth = TRUE,
                   autoFillHeight = FALSE,
                   ...,
                   width = NULL,
                   height = NULL,
                   elementId = NULL) {
  if (is.null(columns))
    columns <- columns_default(data, sort = sort)
  x <- list(
    specs = list(
      records = prepare_data(data),
      columns = columns,
      showHeader = showHeader,
      transpose = transpose,
      frozenColCount = frozenColCount,
      frozenRowCount = frozenRowCount,
      rightFrozenColCount = rightFrozenColCount,
      autoWrapText = autoWrapText,
      autoFillWidth = autoFillWidth,
      autoFillHeight = autoFillHeight,
      ...
    )
  )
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
