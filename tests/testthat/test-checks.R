test_that("unknown variables in vcolumns() give a warning", {
  df <- data.frame(a = 1:2, b = c("x", "y"))
  expect_warning(vtable(df, columns = vcolumns(aa = vcol_props(title = "A"))), "aa")
  expect_no_warning(vtable(df, columns = vcolumns(a = vcol_props(title = "A"))))
  # columns with their own content are not in data
  expect_no_warning(vtable(df, columns = vcolumns(action = vcol_props(cellType = "button", text = "Go"))))
})

test_that("unknown variables in groupBy give an error", {
  df <- data.frame(a = 1:2, b = c("x", "y"))
  expect_error(vtable(df, groupBy = "nope"), "nope")
  expect_error(vtable(df, groupBy = list("b", list(key = "nope"))), "nope")
  expect_no_error(vtable(df, groupBy = "b"))
  expect_no_error(vtable(df, groupBy = list("b", list(key = "a", sort = "asc"))))
})

test_that("date-times are displayed in their time zone by default", {
  df <- data.frame(t = as.POSIXct("2024-01-01 23:30:00", tz = "Europe/Paris"))
  fmt <- vtable(df)$x$specs$columns[[1]]$fieldFormat
  expect_identical(fmt$options$timeZone, "Europe/Paris")
  fmt <- vtable(df, columns = vcolumns(t = vcol_props(format = format_date())))$x$specs$columns[[1]]$fieldFormat
  expect_null(fmt$options$timeZone)
  expect_null(vtable(data.frame(d = Sys.Date()))$x$specs$columns[[1]]$fieldFormat)
  spec <- vtable(df, column_filters = TRUE)$x$specs$columns[[1]]$vtablerFilter
  expect_identical(spec$timeZone, "Europe/Paris")
})

test_that("numbers are not converted to text in lists of values", {
  df <- data.frame(x = c(1e5, 5, NA, 5))
  col <- vtable(df, columns = vcolumns(x = vcol_props(filter = filter_values(), editor = editor_list())))$x$specs$columns[[1]]
  expect_identical(col$vtablerFilter$values, I(c(5, 1e5)))
  expect_identical(col$editor$values, I(c(5, 1e5)))
})

test_that("vtable_edit_data() ignores invalid values", {
  df <- data.frame(d = as.Date(c("2024-01-01", "2024-01-02")), x = c(1, 2), l = c(TRUE, FALSE))
  expect_warning(res <- vtable_edit_data(df, list(row = c(1, 2), field = "d", value = list("abc", "2024-02-02"))), "row\\(s\\) 1")
  expect_identical(res$d, as.Date(c("2024-01-01", "2024-02-02")))
  expect_warning(res <- vtable_edit_data(df, list(row = 1, field = "x", value = list("abc"))), "'x'")
  expect_identical(res, df)
  expect_warning(res <- vtable_edit_data(df, list(row = 1, field = "l", value = list("maybe"))), "'l'")
  expect_identical(res, df)
})

test_that("insert_rows() checks its arguments", {
  df <- data.frame(x = 1:2, y = 1:2)
  expect_error(insert_rows(df, df, position = 0), "position")
  expect_error(insert_rows(df, data.frame(x = 1L)), "y")
  expect_identical(insert_rows(df, df[1, ], position = 1)$x, c(1L, 1L, 2L))
})

test_that("escape_formulas is sent to the table", {
  expect_true(vtable_context_menu(escape_formulas = TRUE)$export$escapeFormulas)
  expect_true("escape_formulas" %in% names(formals(vtable_export)))
})

test_that("undo is available with checkbox columns only", {
  df <- data.frame(ok = c(TRUE, FALSE))
  expect_true(vtable(df, columns = vcolumns(ok = vcol_checkbox()))$x$undo)
  expect_false(vtable(df, columns = vcolumns(ok = vcol_checkbox()), undo = FALSE)$x$undo)
  expect_false(vtable(df, selection = "checkbox")$x$undo)
})
