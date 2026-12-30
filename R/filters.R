
#' Column filters
#'
#' Filters displayed in a popup when clicking the icon in the header of a column.
#' Enable them for all columns with `vtable(column_filters = TRUE)` (the type of filter depends
#' on the type of each column), or for some columns with the `filter` argument of [vcol_props()].
#'
#' * `filter_range()`: a slider with two handles, and inputs for minimum and maximum values,
#'   for numeric columns.
#' * `filter_values()`: a list of values to check, with a search box, for factors, logicals
#'   or character columns with few distinct values.
#' * `filter_text()`: keep rows containing a text (case insensitive).
#' * `filter_date()`: a range of dates, for `Date` and `POSIXct` columns.
#'
#' Filters of several columns are combined (a row must match all of them), and with filters set
#' with [vtable_filter()]. In Shiny, current filters are sent to `input$<outputId>_filters`.
#'
#' @param step Step of the slider. If `NULL`, `1` for integer values, otherwise about one
#'  hundredth of the range of values.
#' @param values Values displayed in the list, in that order. If `NULL` (default), levels of a factor,
#'  or distinct values of the column, sorted.
#' @param search Display a search box above the list of values.
#'
#' @return An object of class `"vtabler_filter"`.
#' @export
#'
#' @name column-filters
#'
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
#' library(palmerpenguins)
#'
#' # Filters on all columns
#' vtable(penguins, column_filters = TRUE)
#'
#' # Filters on some columns only
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     species = vcol_props(filter = filter_values()),
#'     island = vcol_props(filter = filter_text()),
#'     body_mass_g = vcol_props(filter = filter_range(step = 50))
#'   )
#' )
#'
#' # Translate labels
#' vtable(
#'   penguins,
#'   column_filters = TRUE,
#'   filter_labels = list(
#'     search = "Rechercher...",
#'     select_all = "Tout s\u00e9lectionner",
#'     missing = "(Manquant)",
#'     reset = "R\u00e9initialiser"
#'   )
#' )
filter_range <- function(step = NULL) {
  new_filter("range", step = step)
}

#' @export
#' @rdname column-filters
filter_values <- function(values = NULL, search = TRUE) {
  new_filter("values", values = if (!is.null(values)) I(list_values(values)), search = isTRUE(search))
}

#' @export
#' @rdname column-filters
filter_text <- function() {
  new_filter("text")
}

#' @export
#' @rdname column-filters
filter_date <- function() {
  new_filter("date")
}

new_filter <- function(type, ...) {
  structure(dropNulls(list(vtabler_filter = type, ...)), class = "vtabler_filter")
}

#' @export
print.vtabler_filter <- function(x, ...) {
  cat("<vtabler filter:", x$vtabler_filter, ">\n")
  invisible(x)
}

filter_labels_default <- list(
  search = "Search...",
  select_all = "Select all",
  missing = "(Missing)",
  contains = "Contains...",
  min = "Min",
  max = "Max",
  from = "From",
  to = "To",
  reset = "Reset",
  no_values = "No values"
)

# Default filter according to the type of a column
default_filter <- function(x, max_values = 30) {
  if (is.list(x)) return(NULL)
  if (is.factor(x)) return(filter_values(levels(x)))
  if (is.logical(x)) return(filter_values(c("TRUE", "FALSE"), search = FALSE))
  if (inherits(x, c("Date", "POSIXt"))) return(filter_date())
  if (is.numeric(x)) return(filter_range())
  if (is.character(x)) {
    if (length(unique(x)) <= max_values) return(filter_values())
    return(filter_text())
  }
  NULL
}

not_filterable_types <- c("sparkline", "image", "video", "audio", "chart", "button")

# Set filters on columns (stored as `vtablerFilter`, not a VTable option)
process_filters <- function(cols, data, column_filters = FALSE) {
  lapply(cols, function(col) {
    if (!is.null(col$columns)) {
      col$columns <- process_filters(col$columns, data, column_filters)
      return(col)
    }
    spec <- col$vtablerFilter
    col$vtablerFilter <- NULL
    if (identical(col$field, selection_field) || isFALSE(spec))
      return(col)
    if (is.null(spec) && isTRUE(column_filters) && col$field %in% names(data) && !isTRUE(col$cellType %in% not_filterable_types))
      spec <- default_filter(data[[col$field]])
    if (inherits(spec, "vtabler_filter")) {
      x <- data[[col$field]]
      if (identical(spec$vtabler_filter, "values") && is.null(spec$values)) {
        # date-times: values are listed in the browser, where they are written differently
        spec$values <- if (!inherits(x, "POSIXt")) I(distinct_values(x))
      }
      # date-times are filtered on their date in the time zone used to display them
      if (identical(spec$vtabler_filter, "date") && inherits(x, "POSIXt"))
        spec$timeZone <- col$fieldFormat$options$timeZone %||% get_timezone(x)
      col$vtablerFilter <- unclass(spec)
    }
    col
  })
}

has_filters <- function(cols) {
  any(vapply(flatten_columns(cols), function(col) !is.null(col$vtablerFilter), logical(1)))
}


#' Clear column filters of a vtable
#'
#' Remove all filters set with column filters (see [column-filters]), from the server.
#' Filters set with [vtable_filter()] are kept.
#'
#' @param proxy A proxy created with [vtableProxy()].
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
vtable_clear_column_filters <- function(proxy) {
  call_proxy(proxy, "clear_column_filters")
}
