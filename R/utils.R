
dropNulls <- function(x) {
  x[!vapply(x, is.null, FUN.VALUE = logical(1))]
}

list_ <- function(...) {
  dropNulls(list(...))
}

process_data <- function(data) {
  apply(
    X = data,
    MARGIN = 1,
    FUN = as.list
  )
}

