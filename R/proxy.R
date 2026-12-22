
#' Proxy for updating a vtable in Shiny
#'
#' Create a proxy object to modify an existing table rendered with [renderVtable()]
#' without re-rendering it entirely.
#'
#' @param shinyId Single-element character vector indicating the output ID of the
#'   table to modify (if invoked from a Shiny module, the namespace will be added
#'   automatically).
#' @param session The Shiny session object to which the table belongs; usually the
#'   default value will suffice.
#'
#' @return A `vtable_proxy` object, to be used with [vtable_update_data()], [vtable_sort()],
#'  [vtable_filter()], [vtable_select()] and [vtable_clear_selection()].
#'
#' @seealso [vtable-shiny] for inputs sent by the table.
#'
#' @export
#'
#' @example examples/shiny-proxy.R
vtableProxy <- function(shinyId, session = shiny::getDefaultReactiveDomain()) {
  if (is.null(session)) {
    stop("vtableProxy must be called from the server function of a Shiny app.", call. = FALSE)
  }
  ns_prefix <- session$ns("")
  if (nzchar(ns_prefix) && !startsWith(shinyId, ns_prefix)) {
    shinyId <- session$ns(shinyId)
  }
  structure(
    list(id = shinyId, session = session),
    class = "vtable_proxy"
  )
}

call_proxy <- function(proxy, method, ...) {
  stopifnot("'proxy' must be an object created with `vtableProxy()`." = inherits(proxy, "vtable_proxy"))
  proxy$session$sendCustomMessage(
    type = "vtabler-proxy",
    message = list(id = proxy$id, method = method, args = list(...))
  )
  invisible(proxy)
}


#' Update data in a vtable
#'
#' Replace records displayed in a table. Columns configuration is kept,
#' so new data should have the same variables. Current sort state and column
#' filters (see [column-filters]) are kept, selection and filters set with [vtable_filter()] are reset.
#'
#' @param proxy A proxy created with [vtableProxy()].
#' @param data A `data.frame`.
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
vtable_update_data <- function(proxy, data) {
  data <- add_rowid(process_data(data))
  call_proxy(proxy, "update_data", records = data)
}


#' Sort a vtable
#'
#' @param proxy A proxy created with [vtableProxy()].
#' @param field Name(s) of variable(s) to sort by. Use `NULL` to remove sorting.
#' @param order Sort order: `"asc"` or `"desc"`, recycled to the length of `field`.
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
vtable_sort <- function(proxy, field = NULL, order = "asc") {
  if (is.null(field)) {
    return(call_proxy(proxy, "sort", sortState = NULL))
  }
  stopifnot(
    "'order' must be 'asc' or 'desc'." = all(order %in% c("asc", "desc"))
  )
  order <- rep_len(order, length(field))
  sort_state <- lapply(
    X = seq_along(field),
    FUN = function(i) list(field = field[i], order = order[i])
  )
  call_proxy(proxy, "sort", sortState = sort_state)
}


#' Filter a vtable
#'
#' Display only rows matching some values, or a JavaScript predicate.
#' Calling `vtable_filter()` replaces previous filters, call it without
#' filters to display all rows. Selection is reset when filters are updated.
#' These filters are combined with column filters set by users (see [column-filters]).
#'
#' @param proxy A proxy created with [vtableProxy()].
#' @param ... Named arguments, where names are variables and values are the values to keep,
#'  e.g. `species = c("Adelie", "Gentoo")`.
#' @param filter_func A JavaScript function as a character string, taking a record (row) as
#'  argument and returning `true` to keep it, e.g. `"row => row.bill_length_mm > 50"`.
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
vtable_filter <- function(proxy, ..., filter_func = NULL) {
  values <- list2(...)
  if (length(values) > 0)
    stopifnot("All elements in '...' must be named." = is_named(values))
  rules <- lapply(
    X = names(values),
    FUN = function(field) {
      list(filterKey = field, filteredValues = as.list(values[[field]]))
    }
  )
  if (!is.null(filter_func)) {
    stopifnot("'filter_func' must be a character string." = is.character(filter_func) && length(filter_func) == 1)
    rules <- c(rules, list(list(filterFunc = as.character(filter_func))))
  }
  call_proxy(proxy, "filter", filterRules = rules)
}


#' Select rows in a vtable
#'
#' Set selected rows of a table created with `selection = "checkbox"` or `selection = "radio"`,
#' or clear current selection. Selection is sent back to `input$<outputId>_selection`.
#'
#' @param proxy A proxy created with [vtableProxy()].
#' @param rows Indices of rows to select in the original data. Previous selection is replaced.
#'  With `selection = "radio"`, only the first index is used.
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
vtable_select <- function(proxy, rows) {
  rows <- as.integer(rows)
  stopifnot("'rows' must be positive integers." = all(!is.na(rows) & rows > 0))
  call_proxy(proxy, "select", rows = I(rows))
}

#' @rdname vtable_select
#' @export
vtable_clear_selection <- function(proxy) {
  call_proxy(proxy, "clear_selection")
}
