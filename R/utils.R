
dropNulls <- function(x) {
  x[!vapply(x, is.null, FUN.VALUE = logical(1))]
}

list_ <- function(...) {
  dropNulls(list(...))
}

process_data <- function(data) {
  data <- as.data.frame(data)
  # Factors are sent as character, other types (numeric, logical, dates)
  # keep their JSON type: records are serialized column-wise, see `vtable()`.
  is_fct <- vapply(data, is.factor, logical(1))
  data[is_fct] <- lapply(data[is_fct], as.character)
  rownames(data) <- NULL
  data
}


rowid_field <- ".vtabler_rowid"

# Add an internal identifier to records (index of the row in the original data),
# used to report selection and clicks independently of sorting and filtering.
add_rowid <- function(data) {
  data[[rowid_field]] <- seq_len(nrow(data))
  data
}
