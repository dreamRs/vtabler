
#' Context menu
#'
#' Add a menu displayed with a right click on cells, in the `context_menu` argument of [vtable()].
#'
#' @param items Items of the menu, in order. Available items:
#'  * `"copy"`, `"cut"`, `"paste"`: clipboard actions on selected cells
#'    (cut and paste only change editable cells).
#'  * `"insert_row_above"`, `"insert_row_below"`: insert an empty row.
#'  * `"delete_row"`: delete the clicked row, or all selected rows if the clicked cell is selected.
#'  * `"undo"`, `"redo"`: undo or redo edits, see `undo` in [vtable()].
#'  * `"export_csv"`, `"export_excel"`: download data displayed (sorted and filtered) as a CSV or an Excel file.
#'    Excel export loads an additional JavaScript library (about 1 MB).
#'  * `"---"`: a separator.
#'
#'  In Shiny, rows inserted or deleted from the menu are reported in `input$<outputId>_rows`,
#'  see [vtable_rows_data()].
#' @param labels Text of items: a named list or character vector to replace default (English) labels,
#'  e.g. `c(copy = "Copier", paste = "Coller")`.
#' @param custom Custom items, a named character vector where names are keys and values are labels,
#'  e.g. `c(details = "Show details")`. In Shiny, a click on a custom item is sent to
#'  `input$<outputId>_context_menu`: a list with `key`, `row` (index of the row in the original data),
#'  `field` and `value`.
#' @param filename Name of exported files, without extension.
#' @param formatted Export values as formatted in the table (e.g. with [format_number()]),
#'  instead of values from data.
#' @param escape_formulas Prevent texts from being run as formulas in CSV files, see [vtable_export()].
#'
#' @return An object of class `"vtabler_context_menu"`.
#' @export
#'
#' @example examples/shiny-context-menu.R
#'
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
#' library(palmerpenguins)
#'
#' vtable(
#'   penguins,
#'   editable = TRUE,
#'   context_menu = vtable_context_menu()
#' )
#'
#' # Choose and translate items
#' vtable(
#'   penguins,
#'   context_menu = vtable_context_menu(
#'     items = c("copy", "---", "export_csv"),
#'     labels = c(copy = "Copier", export_csv = "Exporter en CSV"),
#'     filename = "manchots"
#'   )
#' )
vtable_context_menu <- function(items = c("copy", "cut", "paste", "---",
                                          "insert_row_above", "insert_row_below", "delete_row", "---",
                                          "undo", "redo", "---",
                                          "export_csv", "export_excel"),
                                labels = NULL,
                                custom = NULL,
                                filename = "table",
                                formatted = FALSE,
                                escape_formulas = FALSE) {
  items <- match.arg(items, names(menu_labels), several.ok = TRUE)
  labels <- modifyList(as.list(menu_labels), as.list(labels %||% list()))
  menu <- lapply(items, function(key) {
    if (identical(key, "---")) return("---")
    list(key = key, label = labels[[key]])
  })
  if (!is.null(custom)) {
    stopifnot(
      "'custom' must be a named character vector." = is.character(custom) && is_named(custom),
      "'custom' keys must not be names of predefined items." = !any(names(custom) %in% names(menu_labels))
    )
    if (length(menu) > 0)
      menu <- c(menu, list("---"))
    menu <- c(menu, lapply(names(custom), function(key) list(key = key, label = unname(custom[[key]]), custom = TRUE)))
  }
  structure(
    list(items = menu, export = list(
      filename = filename,
      formatted = isTRUE(formatted),
      escapeFormulas = isTRUE(escape_formulas)
    )),
    class = "vtabler_context_menu"
  )
}

menu_labels <- c(
  copy = "Copy",
  cut = "Cut",
  paste = "Paste",
  insert_row_above = "Insert row above",
  insert_row_below = "Insert row below",
  delete_row = "Delete row",
  undo = "Undo",
  redo = "Redo",
  export_csv = "Export to CSV",
  export_excel = "Export to Excel",
  "---" = "---"
)

#' @export
print.vtabler_context_menu <- function(x, ...) {
  cat("<vtabler context menu>\n")
  for (item in x$items) {
    if (identical(item, "---")) cat("  ---\n") else cat("  ", item$label, " (", item$key, ")\n", sep = "")
  }
  invisible(x)
}

menu_has <- function(menu, key) {
  if (is.null(menu)) return(FALSE)
  any(vapply(menu$items, function(item) is.list(item) && identical(item$key, key) && !isTRUE(item$custom), logical(1)))
}

excel_dependency <- function() {
  htmltools::htmlDependency(
    name = "vtabler-excel",
    version = as.character(utils::packageVersion("vtabler")),
    src = c(file = "htmlwidgets/lib/vtabler-excel"),
    script = "vtabler-excel.js",
    package = "vtabler",
    all_files = FALSE
  )
}
