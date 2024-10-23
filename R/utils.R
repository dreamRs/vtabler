
dropNulls <- function(x) {
  x[!vapply(x, is.null, FUN.VALUE = logical(1))]
}

list_ <- function(...) {
  dropNulls(list(...))
}

prepare_data <- function(data) {
  apply(
    X = data,
    MARGIN = 1,
    FUN = as.list
  )
}


columns_default <- function(data, sort = TRUE) {
  lapply(
    X = names(data),
    FUN = function(x) {
      list(field = x, title = x, sort = sort)
    }
  )
}
