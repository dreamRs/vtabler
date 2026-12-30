
#' Define columns displayed in table
#'
#' @param ... Named list of column properties.
#' @param .include_all_columns Include other columns not specified in `...` in the table.
#' @param .default_col_props Default properties for columns, see [vcol_props()].
#'  They apply to all columns, including those specified in `...`
#'  (properties set in `...` take precedence).
#' @param .groups Grouped headers: a named list of character vectors, where names are
#'  the titles of groups and values are the variables in each group,
#'  e.g. `list(Bill = c("bill_length_mm", "bill_depth_mm"))`. A group is displayed
#'  at the position of its first variable.
#'
#' @return A named list of class `"vcolumns"` that can be used in [vtable()].
#' @export
#'
#' @importFrom rlang list2 is_named
#'
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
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
#' # Grouped headers
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     .groups = list(
#'       Bill = c("bill_length_mm", "bill_depth_mm"),
#'       Body = c("flipper_length_mm", "body_mass_g")
#'     )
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
                     .default_col_props = vcol_props(),
                     .groups = NULL) {
  cols <- list2(...)
  if (length(cols) > 0)
    stopifnot("All elements in '...' must be named." = is_named(cols))
  class(cols) <- c(class(cols), "vcolumns")
  attr(cols, ".include_all_columns") <- isTRUE(.include_all_columns)
  attr(cols, ".default_col_props") <- .default_col_props
  if (!is.null(.groups)) {
    stopifnot(
      "'.groups' must be a named list of character vectors." =
        is.list(.groups) && is_named(.groups) && all(vapply(.groups, is.character, logical(1)))
    )
  }
  attr(cols, ".groups") <- .groups
  return(cols)
}


#' Columns properties
#'
#' @param title Header name.
#' @param sort Whether to support sorting, or define a function to specify sorting rules.
#' @param width Specifies the column width, which can be a specific value, 'auto', or a percentage like '20%'.
#'  If 'auto' is specified, the column width will be automatically adjusted according to the length of the entire column text.
#'  If a percentage is specified, the current column width will be adjusted according to the total table width.
#' @param max_width Limit the maximum column width of this column.
#' @param min_width Limit the minimum column width of this column.
#' @param format Format of values displayed, see [format_number()] and [format_date()].
#' @param editor Make the column editable, see [editors].
#' @param filter Filter displayed in the header of the column, see [column-filters].
#'  Use `FALSE` to disable the filter of a column when `vtable(column_filters = TRUE)`.
#' @param icon,header_icon Icon(s) displayed in cells or in the header of the column: an icon or a (named) list of icons,
#'  see [icon_svg()].
#' @param style,header_style Style of cells and of the header: a `list` of properties with their JavaScript names
#'  (`color`, `bgColor`, `fontWeight`, `textAlign`, ...), which can be functions written with [JS()],
#'  see [online documentation](https://visactor.io/vtable/option/ListTable-columns-text#style).
#' @param ... Additional parameters, with their JavaScript names, see [online documentation](https://visactor.io/vtable/option/ListTable#columns-text).
#'
#' @return A named list that can be used in [vcolumns()] to define columns properties.
#' @export
#'
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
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
                       max_width = NULL,
                       min_width = NULL,
                       format = NULL,
                       editor = NULL,
                       filter = NULL,
                       icon = NULL,
                       header_icon = NULL,
                       style = NULL,
                       header_style = NULL,
                       ...) {
  args <- old_names(list2(...))
  if (!is.null(filter) && !isFALSE(filter))
    stopifnot("'filter' must be created with `filter_range()`, `filter_values()`, ... or be FALSE." = inherits(filter, "vtabler_filter"))
  if (!is.null(editor))
    stopifnot("'editor' must be created with `editor_input()`, `editor_list()`, ..." = inherits(editor, "vtabler_editor"))
  if (!is.null(format))
    stopifnot("'format' must be created with `format_number()`, `format_date()`, ..." = inherits(format, "vtabler_format"))
  dropNulls(c(list(
    title = title,
    sort = sort,
    width = width,
    maxWidth = max_width,
    minWidth = min_width,
    fieldFormat = if (!is.null(format)) unclass(format),
    editor = editor,
    vtablerFilter = filter,
    icon = icon,
    headerIcon = header_icon,
    style = style,
    headerStyle = header_style
  ), args))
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
  check_columns(columns, data)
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
  cols <- lapply(cols, finalize_column, data = data)
  cols <- group_columns(cols, attr(columns, ".groups"))
  add_column_selection(cols, selection = selection)
}

# Warn about variables not in data (e.g. a typo), which give empty columns.
# Columns with their own content (cell type, format or custom rendering) are allowed.
check_columns <- function(columns, data) {
  content <- c("cellType", "fieldFormat", "customLayout", "customRender", "icon")
  unknown <- Filter(
    function(field) !any(content %in% names(columns[[field]])),
    setdiff(names(columns), names(data))
  )
  if (length(unknown) > 0) {
    warning(
      "vcolumns: variable(s) not found in data: ", paste(unknown, collapse = ", "), ".",
      call. = FALSE
    )
  }
}

check_group_by <- function(group_by, data) {
  fields <- if (is.character(group_by)) {
    group_by
  } else if (is.list(group_by)) {
    # e.g. list("var1", list(key = "var2", sort = "asc"))
    unlist(lapply(group_by, function(x) if (is.list(x)) x$key else if (is.character(x)) x))
  }
  unknown <- setdiff(fields, names(data))
  if (length(unknown) > 0)
    stop("'group_by': variable(s) not found in data: ", paste(unknown, collapse = ", "), ".", call. = FALSE)
}

new_column <- function(field, props, sort = TRUE, default_props = list()) {
  col <- modifyList(
    x = list(field = field, title = field, sort = sort),
    val = default_props %||% list()
  )
  # icons replace the default ones: do not merge them
  col[intersect(c("icon", "headerIcon"), names(props))] <- NULL
  col <- modifyList(col, props %||% list())
  col$field <- field
  return(col)
}

get_cols_field <- function(x) {
  unlist(lapply(x, `[[`, "field"))
}

# Columns at the lowest level (inside groups)
flatten_columns <- function(cols) {
  unlist(
    lapply(cols, function(col) {
      if (!is.null(col$columns)) flatten_columns(col$columns) else list(col)
    }),
    recursive = FALSE
  )
}

group_columns <- function(cols, groups = NULL) {
  if (length(groups) < 1)
    return(cols)
  for (title in names(groups)) {
    fields <- groups[[title]]
    idx <- which(vapply(cols, function(col) isTRUE(col$field %in% fields), logical(1)))
    missing <- setdiff(fields, get_cols_field(cols[idx]))
    if (length(missing) > 0) {
      stop(
        "Group '", title, "': variable(s) not found in table columns (or already in another group): ",
        paste(missing, collapse = ", "), call. = FALSE
      )
    }
    group <- list(title = title, columns = cols[idx])
    cols[[idx[1]]] <- group
    cols <- cols[-idx[-1]]
  }
  cols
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
