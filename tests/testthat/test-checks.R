test_that("unknown variables in vcolumns() give a warning", {
  df <- data.frame(a = 1:2, b = c("x", "y"))
  expect_warning(vtable(df, columns = vcolumns(aa = vcol_props(title = "A"))), "aa")
  expect_no_warning(vtable(df, columns = vcolumns(a = vcol_props(title = "A"))))
  # columns with their own content are not in data
  expect_no_warning(vtable(df, columns = vcolumns(action = vcol_props(cellType = "button", text = "Go"))))
})

test_that("unknown variables in group_by give an error", {
  df <- data.frame(a = 1:2, b = c("x", "y"))
  expect_error(vtable(df, group_by = "nope"), "nope")
  expect_error(vtable(df, group_by = list("b", list(key = "nope"))), "nope")
  expect_no_error(vtable(df, group_by = "b"))
  expect_no_error(vtable(df, group_by = list("b", list(key = "a", sort = "asc"))))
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


test_that("arguments are sent with the names of VTable", {
  df <- data.frame(a = 1:2, b = c("x", "y"))
  specs <- vtable(
    df, group_by = "b", show_header = FALSE, frozen_col_count = 1, right_frozen_col_count = 1,
    width_mode = "adaptive", sort_state = list(field = "a", order = "desc"), default_row_height = 30,
    maintainedColumnCount = 10
  )$x$specs
  expect_identical(specs$groupBy, "b")
  expect_false(specs$showHeader)
  expect_identical(specs$frozenColCount, 1)
  expect_identical(specs$rightFrozenColCount, 1)
  expect_identical(specs$widthMode, "adaptive")
  expect_identical(specs$sortState, list(field = "a", order = "desc"))
  expect_identical(specs$defaultRowHeight, 30)
  expect_identical(specs$maintainedColumnCount, 10)
  expect_false(any(grepl("_", names(specs))))

  col <- vcol_props(max_width = 100, header_style = list(color = "red"), description = "text")
  expect_identical(col, list(maxWidth = 100, headerStyle = list(color = "red"), description = "text"))
})

test_that("old names of arguments still work, with a warning", {
  df <- data.frame(a = 1:2, b = c("x", "y"))
  expect_warning(w <- vtable(df, frozenColCount = 2, widthMode = "autoWidth"), "use `frozen_col_count`")
  expect_identical(w$x$specs$frozenColCount, 2)
  expect_identical(w$x$specs$widthMode, "autoWidth")
  expect_identical(sum(names(w$x$specs) == "frozenColCount"), 1L)

  expect_warning(col <- vcol_props(headerStyle = list(color = "red")), "use `header_style`")
  expect_identical(col, list(headerStyle = list(color = "red")))
  expect_warning(col <- vcol_progressbar(barColor = "red", max = 1), "use `bar_color`")
  expect_identical(col$style$barColor, "red")
  expect_warning(col <- vcol_progressbar(max = 1, minWidth = 50), "use `min_width`")
  expect_identical(col$minWidth, 50)
})
