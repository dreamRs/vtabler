
#' Define columns displayed in table
#'
#' @param ... Named list of column properties.
#' @param .include_all_columns Include other columns not specified in `...` in the table.
#' @param .default_col_props Default properties for columns, see [vcol_props()].
#'
#' @return A named list of class `"vcolumns"` that can be used in [vtable()].
#' @export
#' 
#' @importFrom rlang list2 is_named as_function
#'
#' @examples
vcolumns <- function(...,
                     .include_all_columns = TRUE,
                     .default_col_props = vcol_props()) {
  cols <- list2(...)
  if (length(cols) > 0)
    stopifnot("All elements in '...' must be named." = is_named(cols))
  class(cols) <- c(class(cols), "vcolumns")
  attr(cols, ".include_all_columns") <- isTRUE(.include_all_columns)
  attr(cols, ".default_col_props") <- .default_col_props
  return(cols)
}


#' Columns properties
#'
#' @param title Header name.
#' @param sort Whether to support sorting, or define a function to specify sorting rules.
#' @param width Specifies the column width, which can be a specific value, 'auto', or a percentage like '20%'.
#'  If 'auto' is specified, the column width will be automatically adjusted according to the length of the entire column text. 
#'  If a percentage is specified, the current column width will be adjusted according to the total table width.
#' @param maxWidth Limit the maximum column width of this column.
#' @param minWidth Limit the minimum column width of this column.
#' @param ... Additional parameters, see [online documentation](https://visactor.io/vtable/option/ListTable#columns-text).
#'
#' @return A named list that can be used in [vcolumns()] to define columns properties.
#' @export
#'
#' @examples
vcol_props <- function(title = NULL,
                       sort = NULL,
                       width = NULL,
                       maxWidth = NULL,
                       minWidth = NULL,
                       ...) {
  dropNulls(list2(
    title = title,
    sort = sort,
    width = width,
    maxWidth = maxWidth,
    minWidth = minWidth,
    ...
  ))
}


#' @importFrom utils modifyList
process_columns <- function(data, 
                            columns, 
                            sort = TRUE,
                            selection = NULL) {
  if (is.null(columns))
    return(columns_default(data, sort = sort))
  stopifnot("columns must be an object created with `vcolumns()`." = inherits(columns, "vcolumns"))
  cols <- lapply(
    X = seq_along(columns),
    FUN = function(i) {
      res <- modifyList(
        x = columns[[i]], 
        val = list(
          field = names(columns)[i]
        )
      )
      if (is.null(res$title))
        res$title <-  names(columns)[i]
      if (is.null(res$sort))
        res$sort <- sort
      return(res)
    }
  )
  if (isTRUE(attr(columns, ".include_all_columns"))) {
    cols <- c(
      cols,
      columns_default(
        data = data[, setdiff(names(data), names(columns)), drop = FALSE],
        sort = sort,
        .default_col_props = attr(columns, ".default_col_props")
      )
    )
    cols <- cols[match(x = get_cols_field(cols), table = unique(c(names(data), get_cols_field(cols))))]
  }
  add_column_selection(cols, selection = selection)
}


get_cols_field <- function(x) {
  unlist(lapply(x, `[[`, "field"))
}


#' @importFrom rlang %||%
#' @importFrom utils modifyList
columns_default <- function(data,
                            sort = TRUE,
                            selection = NULL,
                            .default_col_props = NULL) {
  cols <- lapply(
    X = names(data),
    FUN = function(x) {
      modifyList(
        list(field = x, title = x, sort = sort),
        .default_col_props %||% list()
      )
    }
  )
  return(cols)
}

add_column_selection <- function(cols, selection = NULL) {
  if (identical(selection, "checkbox")) {
    cols <- c(
      list(list(
        field = "selection",
        title = "",
        width = 60,
        headerType = "checkbox",
        cellType = "checkbox"
      )),
      cols
    )
  }
  if (identical(selection, "radio")) {
    cols <- c(
      list(list(
        field = "selection",
        title = "",
        width = 60,
        cellType = "radio"
      )),
      cols
    )
  }
  return(cols)
}

