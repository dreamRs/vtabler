df <- data.frame(
  fct = factor(c("a", "b", "a"), levels = c("b", "a", "z")),
  chr_few = c("x", "y", "x"),
  num = c(1.5, NA, 3),
  int = 1:3,
  lgl = c(TRUE, FALSE, NA),
  date = as.Date("2025-01-01") + 0:2,
  stringsAsFactors = FALSE
)
df$chr_many <- c("p", "q", "r")
df$spark <- I(list(1:3, 2:4, 3:5))

get_filter <- function(cols, field) {
  for (col in flatten_columns(cols)) if (identical(col$field, field)) return(col$vtablerFilter)
  NULL
}

test_that("filter helpers", {
  expect_identical(filter_range(step = 5)$step, 5)
  expect_identical(filter_values(c(1, 2))$values, I(c("1", "2")))
  expect_false(filter_values(search = FALSE)$search)
  expect_identical(filter_text()$vtabler_filter, "text")
  expect_identical(filter_date()$vtabler_filter, "date")
  expect_output(print(filter_range()), "range")
  expect_error(vcol_props(filter = "range"))
  expect_false(vcol_props(filter = FALSE)$vtablerFilter)
})

test_that("default filters according to column types", {
  expect_identical(default_filter(df$fct)$values, I(c("b", "a", "z")))
  expect_identical(default_filter(df$lgl)$values, I(c("TRUE", "FALSE")))
  expect_identical(default_filter(df$num)$vtabler_filter, "range")
  expect_identical(default_filter(df$int)$vtabler_filter, "range")
  expect_identical(default_filter(df$date)$vtabler_filter, "date")
  expect_identical(default_filter(df$chr_few)$vtabler_filter, "values")
  expect_identical(default_filter(as.character(1:100))$vtabler_filter, "text")
  expect_null(default_filter(df$spark))
})

test_that("column_filters = TRUE sets filters, not on selection or special columns", {
  w <- vtable(df, column_filters = TRUE, selection = "checkbox", columns = vcolumns(spark = vcol_sparkline(), int = vcol_props(filter = FALSE)))
  cols <- w$x$specs$columns
  expect_true(w$x$columnFilters)
  expect_null(get_filter(cols, ".vtabler_selection"))
  expect_null(get_filter(cols, "spark"))
  expect_null(get_filter(cols, "int"))
  expect_identical(get_filter(cols, "num")$vtabler_filter, "range")
  expect_identical(as.character(get_filter(cols, "chr_few")$values), c("x", "y"))
  expect_false(inherits(get_filter(cols, "num"), "vtabler_filter"))
  expect_identical(w$x$filterLabels$select_all, "Select all")
})

test_that("filters on some columns, labels, and no filter by default", {
  w <- vtable(df, columns = vcolumns(chr_many = vcol_props(filter = filter_values()), .groups = list(G = c("num", "int"))),
              filter_labels = list(reset = "Effacer"))
  cols <- w$x$specs$columns
  expect_identical(as.character(get_filter(cols, "chr_many")$values), c("p", "q", "r"))
  expect_null(get_filter(cols, "num"))
  expect_identical(w$x$filterLabels$reset, "Effacer")
  expect_identical(w$x$filterLabels$search, "Search...")

  w <- vtable(df)
  expect_false(w$x$columnFilters)
  expect_null(w$x$filterLabels)
  expect_null(get_filter(w$x$specs$columns, "num"))
  expect_error(vtable(df, column_filters = TRUE, filter_labels = list("a")))
})

test_that("vtable_clear_column_filters() sends message", {
  session <- fake_session()
  vtable_clear_column_filters(vtableProxy("tab", session = session))
  expect_identical(session$messages[[1]]$message$method, "clear_column_filters")
})
