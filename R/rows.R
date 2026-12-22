
#' Add or delete rows in a vtable
#'
#' Add rows to a table, or delete some rows, without re-rendering it. Sorting, filters and
#' selection are kept. Row indices used by the table (in `input$<outputId>_selection`,
#' `input$<outputId>_edit`, `input$<outputId>_click`, ...) stay equal to row indices in your data,
#' provided you make the same change to the data in R (see examples): after adding rows at
#' `position`, the following rows are shifted, and after deleting rows, the following rows move up.
#'
#' @param proxy A proxy created with [vtableProxy()].
#' @param data A `data.frame` with the same variables as the data in the table.
#' @param position Index of the first new row in the data. If `NULL` (default), rows are added at the end.
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
#'
#' @example examples/shiny-rows.R
vtable_add_rows <- function(proxy, data, position = NULL) {
  if (!is.null(position)) {
    position <- as.integer(position)
    stopifnot("'position' must be a positive integer." = length(position) == 1 && !is.na(position) && position > 0)
  }
  call_proxy(proxy, "add_rows", records = process_data(data), position = position)
}

#' @param rows Indices of rows to delete.
#' @export
#' @rdname vtable_add_rows
vtable_delete_rows <- function(proxy, rows) {
  rows <- as.integer(rows)
  stopifnot("'rows' must be positive integers." = all(!is.na(rows) & rows > 0))
  call_proxy(proxy, "delete_rows", rows = I(unique(rows)))
}


#' Insert rows in a data.frame
#'
#' Helper to make in R the same change as [vtable_add_rows()].
#'
#' @param data A `data.frame`.
#' @param rows A `data.frame` with rows to add.
#' @param position Index of the first new row. If `NULL` (default), rows are added at the end.
#'
#' @return `data` with new rows.
#' @export
#'
#' @examples
#' insert_rows(data.frame(x = 1:3), data.frame(x = 10), position = 2)
insert_rows <- function(data, rows, position = NULL) {
  n <- nrow(data)
  if (!is.null(position)) {
    position <- as.integer(position)
    stopifnot("'position' must be a positive integer." = length(position) == 1 && !is.na(position) && position > 0)
  }
  missing_vars <- setdiff(names(data), names(rows))
  if (length(missing_vars) > 0)
    stop("insert_rows: variable(s) not found in 'rows': ", paste(missing_vars, collapse = ", "), ".", call. = FALSE)
  if (is.null(position) || position > n)
    position <- n + 1
  before <- data[seq_len(position - 1), , drop = FALSE]
  after <- data[seq_len(n - position + 1) + position - 1, , drop = FALSE]
  res <- rbind(before, rows[, names(data), drop = FALSE], after)
  rownames(res) <- NULL
  res
}


#' Apply rows added or deleted in a vtable
#'
#' Update a `data.frame` with rows inserted or deleted from the context menu of a table
#' (`input$<outputId>_rows`, see [vtable_context_menu()]): new rows are filled with `NA`.
#'
#' @param data The `data.frame` displayed in the table.
#' @param rows Value of `input$<outputId>_rows`: a list with `action` (`"add"` or `"delete"`),
#'  and `position` and `n` (for `"add"`) or `rows` (for `"delete"`).
#'
#' @return `data` with rows added or deleted.
#' @export
#'
#' @examples
#' data <- data.frame(x = 1:3, y = c("a", "b", "c"))
#' vtable_rows_data(data, list(action = "add", position = 2, n = 1))
#' vtable_rows_data(data, list(action = "delete", rows = c(1, 3)))
vtable_rows_data <- function(data, rows) {
  if (is.null(rows) || is.null(rows$action))
    return(data)
  if (identical(rows$action, "add")) {
    n <- as.integer(rows$n %||% 1)
    new <- data[rep(NA_integer_, n), , drop = FALSE]
    res <- insert_rows(data, new, position = rows$position)
  } else if (identical(rows$action, "delete")) {
    idx <- as.integer(unlist(rows$rows))
    idx <- idx[!is.na(idx) & idx >= 1 & idx <= nrow(data)]
    if (length(idx) < 1)
      return(data)
    res <- data[-idx, , drop = FALSE]
  } else {
    warning("vtable_rows_data: unknown action '", rows$action, "'.", call. = FALSE)
    return(data)
  }
  rownames(res) <- NULL
  res
}
