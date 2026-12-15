
dropNulls <- function(x) {
  x[!vapply(x, is.null, FUN.VALUE = logical(1))]
}

list_ <- function(...) {
  dropNulls(list(...))
}

process_data <- function(data) {
  data <- as.data.frame(data)
  # Factors are sent as character, other types (numeric, logical, dates)
  # keep their JSON type: records are serialized row-wise, see `vtable()`.
  is_fct <- vapply(data, is.factor, logical(1))
  data[is_fct] <- lapply(data[is_fct], as.character)
  rownames(data) <- NULL
  data
}

