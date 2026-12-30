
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
#'  * `input$table_icon_click`: a list with the `name` of the clicked icon, its `row` and variable (`field`),
#'    for clickable icons, see [icon_svg()] and [vcol_actions()].
#'  * `input$table_edit`: edits made in the table, a list with `row` (index of rows in the original data),
#'    `field`, `value` (new values) and `old` (previous values). Several cells can be sent at once
#'    (paste, fill handle). Clicks on checkboxes of a [vcol_checkbox()] column are sent as edits too.
#'    See [vtable_edit_data()] to apply them to your data.
#'  * `input$table_rows`: rows inserted or deleted from the context menu, see [vtable_rows_data()].
#'  * `input$table_context_menu`: clicks on custom items of the context menu, see [vtable_context_menu()].
#'  * `input$table_filters`: active column filters (see [column-filters]), a named list with, for each
#'    filtered variable, its `type` and `min`/`max`, `values` or `text`, and whether missing values are kept (`na`).
#'  * `input$table_sort`: current sort state, a list with `field` and `order`
#'    (character vectors, several values if the table is sorted on multiple columns),
#'    `NULL` when the table is not sorted.
#'
#' To modify a table without re-rendering it, see [vtableProxy()].
#'
#' @inheritParams htmlwidgets::shinyWidgetOutput
#' @inheritParams htmlwidgets::shinyRenderWidget
#'
#' @return `vtableOutput()` returns an output to use in the interface of the application, and `renderVtable()`
#'  a render function to assign to this output in the server.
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

