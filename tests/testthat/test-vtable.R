df <- data.frame(
  a = c(1.5, 2, NA),
  b = factor(c("x", "y", "z")),
  c = c(TRUE, FALSE, TRUE),
  d = as.Date("2024-01-01") + 0:2
)

get_records_json <- function(widget) {
  args <- c(list(x = widget$x), attr(widget$x, "TOJSON_ARGS"))
  json <- do.call(htmlwidgets:::toJSON2, args)
  jsonlite::fromJSON(json, simplifyVector = FALSE)$specs$records
}

test_that("vtable() returns an htmlwidget", {
  w <- vtable(df)
  expect_s3_class(w, "vtable")
  expect_s3_class(w, "htmlwidget")
})

test_that("records keep their types and are serialized column-wise", {
  records <- get_records_json(vtable(df))
  expect_named(records, c("a", "b", "c", "d", ".vtabler_rowid"))
  expect_length(records$a, 3)
  expect_identical(records$a[[1]], 1.5)
  expect_identical(records$b[[1]], "x")
  expect_identical(records$c[[1]], TRUE)
  expect_identical(records$d[[1]], "2024-01-01")
  expect_null(records$a[[3]])
  expect_identical(records$.vtabler_rowid[[3]], 3L)
})

test_that("a single row is serialized as arrays of length one", {
  records <- get_records_json(vtable(df[1, ]))
  expect_type(records$a, "list")
  expect_length(records$a, 1)
})

test_that("columns = NULL works", {
  w <- vtable(df, columns = NULL, selection = "checkbox")
  fields <- vapply(w$x$specs$columns, `[[`, character(1), "field")
  expect_identical(fields, c(".vtabler_selection", names(df)))
})

test_that("specified columns keep data order", {
  cols <- process_columns(df, vcolumns(c = vcol_props(title = "C")))
  expect_identical(get_cols_field(cols), names(df))
  expect_identical(cols[[3]]$title, "C")

  cols <- process_columns(df, vcolumns(d = vcol_props(), b = vcol_props()))
  expect_identical(get_cols_field(cols), names(df))
})

test_that(".include_all_columns = FALSE keeps only specified columns, in given order", {
  cols <- process_columns(
    df,
    vcolumns(d = vcol_props(), a = vcol_props(), .include_all_columns = FALSE)
  )
  expect_identical(get_cols_field(cols), c("d", "a"))
})

test_that(".default_col_props applies to all columns, specified props win", {
  cols <- process_columns(
    df,
    vcolumns(
      a = vcol_props(title = "A", width = 200),
      .default_col_props = vcol_props(width = 100, style = list(textAlign = "center"))
    )
  )
  expect_identical(cols[[1]]$width, 200)
  expect_identical(cols[[1]]$style$textAlign, "center")
  expect_identical(cols[[2]]$width, 100)
  expect_identical(cols[[2]]$style$textAlign, "center")
})

test_that("sort argument is used as default for columns", {
  cols <- process_columns(df, vcolumns(a = vcol_props(sort = TRUE)), sort = FALSE)
  expect_true(cols[[1]]$sort)
  expect_false(cols[[2]]$sort)
})

test_that("selection column does not collide with data", {
  df2 <- data.frame(selection = 1:2)
  w <- vtable(df2, selection = "radio")
  cols <- w$x$specs$columns
  expect_identical(cols[[1]]$field, ".vtabler_selection")
  expect_identical(cols[[1]]$cellType, "radio")
  expect_null(cols[[1]]$headerType)
  expect_identical(cols[[2]]$field, "selection")
  expect_identical(w$x$selectionField, ".vtabler_selection")
  expect_error(vtable(df2, selection = "multiple"))
})

test_that("theme is passed to the widget", {
  expect_identical(vtable(df, theme = "dark")$x$specs$theme, "dark")
  expect_null(vtable(df)$x$specs$theme)
})

test_that("vcolumns() requires named arguments", {
  expect_error(vcolumns(vcol_props()))
})
