
#' Cell editors
#'
#' Make a column editable, to be used in the `editor` argument of [vcol_props()],
#' or for all columns with `vtable(editable = TRUE)`.
#' Edited values are converted to the type of the column (numeric, integer, logical, date, ...):
#' an invalid value (e.g. text in a numeric column) is rejected and the previous value is restored.
#' In Shiny, edits are sent to `input$<outputId>_edit`, see [vtable_edit_data()].
#'
#' @param validate A JavaScript function as a character string, taking the new value,
#'  the previous value and the record (row) as arguments, and returning `true` to accept
#'  the new value or `false` to reject it, e.g. `"value => value >= 0"`.
#'
#' @return An object of class `"vtabler_editor"`.
#' @export
#'
#' @name editors
#'
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
#' library(palmerpenguins)
#'
#' # Make all columns editable (editor chosen according to column type)
#' vtable(penguins, editable = TRUE)
#'
#' # Choose editors for some columns
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     species = vcol_props(editor = editor_list(c("Adelie", "Chinstrap", "Gentoo"))),
#'     bill_length_mm = vcol_props(editor = editor_input(validate = "value => value > 0")),
#'     sex = vcol_props(editor = editor_list(c("female", "male")))
#'   )
#' )
#'
#' # Edit on single click
#' vtable(
#'   data.frame(task = c("Code", "Tests"), due = as.Date(c("2025-01-10", "2025-01-20"))),
#'   editable = TRUE,
#'   edit_trigger = "click"
#' )
editor_input <- function(validate = NULL) {
  new_editor("input", validate = validate)
}

#' @export
#' @rdname editors
editor_textarea <- function(validate = NULL) {
  new_editor("textarea", validate = validate)
}

#' @export
#' @rdname editors
editor_date <- function(validate = NULL) {
  new_editor("date", validate = validate)
}

#' @param values Possible values. If `NULL` (default), levels of a factor column,
#'  or `TRUE`/`FALSE` for a logical column.
#' @export
#' @rdname editors
editor_list <- function(values = NULL, validate = NULL) {
  new_editor("list", values = if (!is.null(values)) I(list_values(values)), validate = validate)
}

new_editor <- function(type, ..., validate = NULL) {
  if (!is.null(validate))
    stopifnot("'validate' must be a character string." = is.character(validate) && length(validate) == 1)
  structure(
    dropNulls(list(vtabler_editor = type, ..., validate = validate)),
    class = "vtabler_editor"
  )
}

#' @export
print.vtabler_editor <- function(x, ...) {
  cat("<vtabler editor:", x$vtabler_editor, ">\n")
  invisible(x)
}


# Type of each column, used to convert edited values in JS and in vtable_edit_data()
get_field_types <- function(data) {
  lapply(data, function(x) {
    if (is.factor(x)) return("factor")
    if (inherits(x, "Date")) return("date")
    if (inherits(x, "POSIXt")) return("datetime")
    if (is.logical(x)) return("logical")
    if (is.integer(x)) return("integer")
    if (is.numeric(x)) return("numeric")
    if (is.character(x)) return("character")
    "other"
  })
}

# Default editor for a column according to its type
default_editor <- function(x) {
  if (is.factor(x)) return(editor_list(levels(x)))
  if (inherits(x, "Date")) return(editor_date())
  if (is.logical(x)) return(editor_list(c("TRUE", "FALSE")))
  if (inherits(x, "POSIXt") || is.list(x)) return(NULL)
  if (is.numeric(x) || is.character(x)) return(editor_input())
  NULL
}

not_editable_types <- c("sparkline", "image", "video", "audio", "checkbox", "radio", "chart", "button", "switch")

# Set editors on columns: default editors with editable = TRUE, and unclass editors
process_editors <- function(cols, data, editable = FALSE) {
  lapply(cols, function(col) {
    if (!is.null(col$columns)) {
      col$columns <- process_editors(col$columns, data, editable)
      return(col)
    }
    if (identical(col$field, selection_field))
      return(col)
    if (is.null(col$editor) && isTRUE(editable) && col$field %in% names(data) && !isTRUE(col$cellType %in% not_editable_types)) {
      col$editor <- default_editor(data[[col$field]])
    }
    if (inherits(col$editor, "vtabler_editor")) {
      if (identical(col$editor$vtabler_editor, "list") && is.null(col$editor$values)) {
        col$editor$values <- I(distinct_values(data[[col$field]]))
      }
      col$editor <- unclass(col$editor)
    }
    col
  })
}

# Checkbox columns, other than the selection column: a click changes the value
has_checkboxes <- function(cols) {
  any(vapply(
    flatten_columns(cols),
    function(col) identical(col$cellType, "checkbox") && !identical(col$field, selection_field),
    logical(1)
  ))
}

has_editors <- function(cols) {
  any(vapply(flatten_columns(cols), function(col) !is.null(col$editor), logical(1)))
}



#' Apply edits to data
#'
#' Update a `data.frame` with edits made in a table (`input$<outputId>_edit`),
#' converting values to the type of each column. Values that can not be converted
#' (e.g. an invalid date) are ignored with a warning.
#'
#' @param data The `data.frame` displayed in the table.
#' @param edit Value of `input$<outputId>_edit`: a list with `row` (index of rows in `data`),
#'  `field` (variables names), `value` (new values) and `old` (previous values).
#'
#' @return `data` with new values.
#' @export
#'
#' @examples
#' data <- data.frame(x = c(1, 2, 3), y = factor(c("a", "b", "a")))
#'
#' # In Shiny, edit would be input$<outputId>_edit
#' edit <- list(row = c(1, 3), field = c("x", "y"), value = list("10", "b"))
#' vtable_edit_data(data, edit)
#'
#' @example examples/shiny-edit.R
vtable_edit_data <- function(data, edit) {
  if (is.null(edit) || length(edit$row) < 1)
    return(data)
  rows <- as.integer(unlist(edit$row))
  fields <- rep_len(as.character(unlist(edit$field)), length(rows))
  values <- edit$value
  if (is.null(values))
    values <- vector("list", length(rows))
  values <- rep_len(as.list(values), length(rows))
  keep <- rep_len(TRUE, length(rows))
  for (i in seq_along(rows)) {
    if (!fields[i] %in% names(data)) {
      warning("vtable_edit_data: variable '", fields[i], "' not found in data.", call. = FALSE)
      keep[i] <- FALSE
    } else if (is.na(rows[i]) || rows[i] < 1 || rows[i] > nrow(data)) {
      warning("vtable_edit_data: row ", rows[i], " not found in data.", call. = FALSE)
      keep[i] <- FALSE
    }
  }
  # one assignment per variable (a copy of the column for each edit is slow on large data)
  for (field in unique(fields[keep])) {
    idx <- which(keep & fields == field)
    # the last edit of a cell wins
    idx <- idx[!duplicated(rows[idx], fromLast = TRUE)]
    data[[field]] <- set_values(data[[field]], rows[idx], values[idx], field = field)
  }
  data
}

is_empty_value <- function(value) {
  is.null(value) || length(value) < 1 || (length(value) == 1 && is.na(value)) || identical(value, "")
}

# Set values (a list of values sent by the browser) at positions i of x, converted to the type of x
set_values <- function(x, i, values, field = "") {
  empty <- vapply(values, is_empty_value, logical(1))
  if (any(empty))
    x[i[empty]] <- NA
  if (all(empty))
    return(x)
  i <- i[!empty]
  values <- lapply(values[!empty], `[[`, 1)
  convert <- value_converter(x)
  if (is.null(convert)) {
    for (k in seq_along(i)) x[i[k]] <- values[[k]]
    return(x)
  }
  values <- lapply(values, function(value) tryCatch(suppressWarnings(convert(value)), error = function(e) NA))
  invalid <- vapply(values, is.na, logical(1))
  if (any(invalid)) {
    warning(
      "vtable_edit_data: invalid value(s) ignored for variable '", field, "', row(s) ",
      paste(i[invalid], collapse = ", "), ".", call. = FALSE
    )
    i <- i[!invalid]
    values <- values[!invalid]
    if (length(i) < 1)
      return(x)
  }
  values <- do.call(c, values)
  if (is.factor(x)) {
    new_levels <- setdiff(unique(values), levels(x))
    if (length(new_levels) > 0)
      levels(x) <- c(levels(x), new_levels)
  }
  x[i] <- values
  x
}

# Function converting a value sent by the browser to the type of x, NULL for other types
value_converter <- function(x) {
  if (is.factor(x)) return(as.character)
  if (inherits(x, "Date")) return(as.Date)
  if (inherits(x, "POSIXt")) {
    tz <- attr(x, "tzone")
    return(function(value) parse_datetime(value, tz = tz))
  }
  if (is.logical(x)) return(as.logical)
  if (is.integer(x)) return(as.integer)
  if (is.numeric(x)) return(function(value) as.numeric(gsub(",", ".", value, fixed = TRUE)))
  if (is.character(x)) return(as.character)
  NULL
}


# Parse date-times sent by the browser (ISO 8601, with "T" and optional "Z" for UTC)
parse_datetime <- function(value, tz = NULL) {
  tz <- if (length(tz) > 0) tz[1] else ""
  value <- as.character(value)
  formats <- c("%Y-%m-%dT%H:%M:%OS", "%Y-%m-%d %H:%M:%OS", "%Y-%m-%dT%H:%M", "%Y-%m-%d %H:%M", "%Y-%m-%d")
  if (grepl("Z$", value)) {
    res <- as.POSIXct(sub("Z$", "", value), tz = "UTC", tryFormats = formats)
    attr(res, "tzone") <- tz
    return(res)
  }
  as.POSIXct(value, tz = tz, tryFormats = formats)
}


#' Update cells values of a vtable
#'
#' Change values of some cells in a table, e.g. to restore a value rejected by a validation
#' made in R. Changes made with this function are not sent back to `input$<outputId>_edit`.
#'
#' @param proxy A proxy created with [vtableProxy()].
#' @param rows Indices of rows in the original data.
#' @param field Variable(s) to update, recycled to the length of `rows`.
#' @param values New values, recycled to the length of `rows`.
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
vtable_update_cells <- function(proxy, rows, field, values) {
  rows <- as.integer(rows)
  stopifnot(
    "'rows' must be positive integers." = all(!is.na(rows) & rows > 0),
    "'field' must be a character vector." = is.character(field)
  )
  n <- length(rows)
  if (inherits(values, c("Date", "POSIXt")))
    values <- format(values, if (inherits(values, "Date")) "%Y-%m-%d" else "%Y-%m-%dT%H:%M:%SZ", tz = "UTC")
  if (is.factor(values))
    values <- as.character(values)
  values <- rep_len(as.list(values), n)
  values <- lapply(values, function(v) if (length(v) == 1 && is.na(v)) NULL else v)
  call_proxy(
    proxy, "update_cells",
    rows = I(rows),
    field = I(rep_len(field, n)),
    values = values
  )
}
