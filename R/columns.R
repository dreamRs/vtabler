
#' Define columns displayed in table
#'
#' @param ... Named list of column properties.
#' @param .include_all_columns Include other columns not specified in `...` in the table.
#' @param .default_col_props Default properties for columns, see [vcol_props()].
#'  They apply to all columns, including those specified in `...`
#'  (properties set in `...` take precedence).
#'
#' @return A named list of class `"vcolumns"` that can be used in [vtable()].
#' @export
#'
#' @importFrom rlang list2 is_named
#'
#' @examples
#' library(palmerpenguins)
#'
#' # Configure one column, keep all others
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     species = vcol_props(title = "Species", width = 200)
#'   )
#' )
#'
#' # Display only specified columns
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     species = vcol_props(title = "Species"),
#'     bill_length_mm = vcol_props(title = "Bill length"),
#'     .include_all_columns = FALSE
#'   )
#' )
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
#' library(palmerpenguins)
#'
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     species = vcol_props(title = "Species", sort = FALSE, width = 200),
#'     .default_col_props = vcol_props(style = list(textAlign = "center"))
#'   )
#' )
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
#' @importFrom rlang %||%
process_columns <- function(data,
                            columns = NULL,
                            sort = TRUE,
                            selection = NULL) {
  if (is.null(columns))
    columns <- vcolumns()
  stopifnot("columns must be an object created with `vcolumns()`." = inherits(columns, "vcolumns"))
  default_props <- attr(columns, ".default_col_props") %||% list()
  cols <- lapply(
    X = names(columns),
    FUN = function(field) {
      new_column(
        field = field,
        props = columns[[field]],
        sort = sort,
        default_props = default_props
      )
    }
  )
  if (isTRUE(attr(columns, ".include_all_columns"))) {
    others <- setdiff(names(data), names(columns))
    cols <- c(
      cols,
      lapply(
        X = others,
        FUN = new_column,
        props = list(),
        sort = sort,
        default_props = default_props
      )
    )
    # Columns in data keep data order, extra columns (not in data) go last
    cols <- cols[order(match(get_cols_field(cols), names(data)), na.last = TRUE)]
  }
  add_column_selection(cols, selection = selection)
}

new_column <- function(field, props, sort = TRUE, default_props = list()) {
  col <- modifyList(
    x = list(field = field, title = field, sort = sort),
    val = default_props %||% list()
  )
  col <- modifyList(col, props %||% list())
  col$field <- field
  return(col)
}

get_cols_field <- function(x) {
  unlist(lapply(x, `[[`, "field"))
}

columns_default <- function(data, sort = TRUE, .default_col_props = NULL) {
  process_columns(
    data = data,
    columns = vcolumns(.default_col_props = .default_col_props),
    sort = sort
  )
}

selection_field <- ".vtabler_selection"

add_column_selection <- function(cols, selection = NULL) {
  if (is.null(selection))
    return(cols)
  selection <- match.arg(selection, c("checkbox", "radio"))
  col <- list(
    field = selection_field,
    title = "",
    width = 60,
    cellType = selection
  )
  if (identical(selection, "checkbox"))
    col$headerType <- "checkbox"
  c(list(col), cols)
}
