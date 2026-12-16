
#' Export data from a vtable
#'
#' Download rows displayed in a table (sorted and filtered) as a CSV or an Excel file,
#' from the browser. Also available in [vtable_context_menu()].
#'
#' @param proxy A proxy created with [vtableProxy()].
#' @param format `"csv"` or `"xlsx"`. Excel export requires `vtable(export_excel = TRUE)`.
#' @param filename Name of the file, without extension.
#' @param formatted Export values as formatted in the table instead of values from data.
#' @param sep Field separator for CSV files.
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
vtable_export <- function(proxy, format = c("csv", "xlsx"), filename = "table", formatted = FALSE, sep = ",") {
  format <- match.arg(format)
  call_proxy(
    proxy, "export",
    format = format,
    filename = paste0(filename, ".", format),
    formatted = isTRUE(formatted),
    sep = sep
  )
}


#' Undo or redo edits in a vtable
#'
#' Same as `Ctrl+Z` and `Ctrl+Y` in the table, see `undo` in [vtable()].
#' Values restored are sent to `input$<outputId>_edit`.
#'
#' @param proxy A proxy created with [vtableProxy()].
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
vtable_undo <- function(proxy) {
  call_proxy(proxy, "undo")
}

#' @export
#' @rdname vtable_undo
vtable_redo <- function(proxy) {
  call_proxy(proxy, "redo")
}
