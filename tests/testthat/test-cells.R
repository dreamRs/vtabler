test_that("vcol_progressbar() sets cell type, style and max from data", {
  df <- data.frame(x = c(2, 8, NA), y = 1:3)
  col <- vcol_progressbar(title = "X", bar_color = "red", width = 100)
  expect_identical(col$cellType, "progressbar")
  expect_identical(col$min, 0)
  expect_null(col$max)
  expect_identical(col$style$barColor, "red")
  expect_identical(col$width, 100)
  cols <- process_columns(df, vcolumns(x = col))
  expect_identical(cols[[1]]$max, 8)
  cols <- process_columns(df, vcolumns(x = vcol_progressbar(max = 20)))
  expect_identical(cols[[1]]$max, 20)
  expect_null(cols[[1]]$maxWidth)
  expect_null(cols[[1]]$minWidth)
  expect_error(vcol_progressbar(bar_type = "other"))
})

test_that("vcol_sparkline() builds a sparkline spec", {
  col <- vcol_sparkline(color = "green", points = "all", domain = c(0, 10))
  expect_identical(col$cellType, "sparkline")
  expect_identical(col$sparklineSpec$type, "line")
  expect_identical(col$sparklineSpec$pointShowRule, "all")
  expect_identical(col$sparklineSpec$yField, list(field = "y", domain = c(0, 10)))
  expect_identical(col$sparklineSpec$line$style$stroke, "green")
  expect_false(col$sort)
  expect_true(vcol_sparkline(sort = TRUE)$sort)
  expect_identical(vcol_sparkline(spec = list(smooth = TRUE))$sparklineSpec$smooth, TRUE)
})

test_that("vcol_link(), vcol_image() and vcol_checkbox()", {
  link <- vcol_link(template = "https://example.com/{id}")
  expect_identical(link$cellType, "link")
  expect_identical(link$templateLink, "https://example.com/{id}")
  expect_false(link$linkDetect)
  expect_true(vcol_link()$linkDetect)
  img <- vcol_image(keep_aspect_ratio = FALSE)
  expect_identical(img$cellType, "image")
  expect_false(img$keepAspectRatio)
  cb <- vcol_checkbox(disable = TRUE)
  expect_identical(cb$cellType, "checkbox")
  expect_true(cb$disable)
})

test_that("format helpers", {
  f <- format_number(digits = 2, locale = "fr-FR", suffix = " g")
  expect_s3_class(f, "vtabler_format")
  expect_identical(f$vtabler_format, "number")
  expect_identical(f$options$maximumFractionDigits, 2)
  expect_identical(f$suffix, " g")
  expect_identical(format_percent()$options$style, "percent")
  expect_identical(format_currency("EUR")$options$currency, "EUR")
  d <- format_date(date_style = "long", time_zone = "Europe/Paris")
  expect_identical(d$vtabler_format, "date")
  expect_identical(d$options$dateStyle, "long")
  d <- format_date(options = list(year = "numeric", month = "short"))
  expect_null(d$options$dateStyle)
  expect_identical(d$options$month, "short")
  expect_output(print(f), "number")
})

test_that("vcol_props(format = ) sets fieldFormat", {
  col <- vcol_props(format = format_number(digits = 1))
  expect_identical(col$fieldFormat$vtabler_format, "number")
  expect_false(inherits(col$fieldFormat, "vtabler_format"))
  expect_error(vcol_props(format = "%.2f"))
})

test_that("grouped headers", {
  df <- data.frame(a = 1, b = 2, c = 3, d = 4)
  cols <- process_columns(
    df,
    vcolumns(.groups = list(G1 = c("b", "c"))),
    selection = "checkbox"
  )
  expect_length(cols, 4)
  expect_identical(cols[[1]]$field, ".vtabler_selection")
  expect_identical(cols[[2]]$field, "a")
  expect_identical(cols[[3]]$title, "G1")
  expect_identical(get_cols_field(cols[[3]]$columns), c("b", "c"))
  expect_identical(cols[[4]]$field, "d")
  expect_identical(get_cols_field(flatten_columns(cols)), c(".vtabler_selection", "a", "b", "c", "d"))

  # group placed at the position of its first variable
  cols <- process_columns(df, vcolumns(.groups = list(G = c("d", "a"))))
  expect_identical(cols[[1]]$title, "G")
  expect_identical(get_cols_field(cols[[1]]$columns), c("a", "d"))

  expect_error(process_columns(df, vcolumns(.groups = list(G = c("a", "z")))), "z")
  expect_error(process_columns(df, vcolumns(.groups = list(G = c("a"), H = c("a")))), "another group")
  expect_error(vcolumns(.groups = list(c("a", "b"))))
})
