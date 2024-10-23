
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


columns_default <- function(data,
                            sort = TRUE,
                            selection = NULL) {
  cols <- lapply(
    X = names(data),
    FUN = function(x) {
      list(field = x, title = x, sort = sort)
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
