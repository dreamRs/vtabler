svg <- '<svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M0 0h24v24"/></svg>'

get_col <- function(w, i = 1) w$x$specs$columns[[i]]

test_that("icon_svg() prepares SVG code to be used as an image", {
  icon <- icon_svg(svg, color = "red", size = c(16, 12))
  expect_match(icon$svg, 'xmlns="http://www.w3.org/2000/svg"', fixed = TRUE)
  expect_match(icon$svg, '<svg width="16" height="12"', fixed = TRUE)
  expect_match(icon$svg, 'fill="red"', fixed = TRUE)
  expect_no_match(icon$svg, 'width="24"', fixed = TRUE)
  expect_identical(c(icon$width, icon$height), c(16, 12))
  # size in style, other properties are kept
  icon <- icon_svg('<svg viewBox="0 0 1 1" style="height:1em;width:0.8em;stroke-width:2;fill:currentColor;"></svg>', color = "blue")
  expect_match(icon$svg, 'style="stroke-width:2;fill:blue;"', fixed = TRUE)
  # without viewBox the size can not be changed
  expect_match(icon_svg('<svg width="24" height="24"></svg>')$svg, 'width="24" height="24"', fixed = TRUE)
  expect_error(icon_svg("trash"), "SVG")
})

test_that("icons are added to columns", {
  df <- data.frame(a = 1:2, img = c("x.png", "y.png"))
  icon <- icon_svg(svg)
  col <- get_col(vtable(df, columns = vcolumns(a = vcol_props(icon = icon, header_icon = icon))))
  expect_length(col$icon, 1)
  expect_identical(col$icon[[1]]$name, "icon")
  expect_identical(col$icon[[1]]$positionType, "contentLeft")
  expect_identical(col$headerIcon[[1]]$positionType, "contentRight")
  expect_null(col$icon[[1]]$hover)
  # several icons, raw VTable icons
  col <- get_col(vtable(df, columns = vcolumns(a = vcol_props(icon = list(x = icon, icon, list(type = "text", content = "z"))))))
  expect_identical(col$icon[[1]]$name, "x")
  expect_identical(col$icon[[2]]$name, "icon2")
  expect_identical(col$icon[[3]], list(type = "text", content = "z"))
  # names of registered icons and functions are not changed
  expect_identical(get_col(vtable(df, columns = vcolumns(a = vcol_props(icon = "order"))))$icon, "order")
  js <- htmlwidgets::JS("() => []")
  expect_identical(get_col(vtable(df, columns = vcolumns(a = vcol_props(icon = js))))$icon, js)
  # other columns types
  expect_length(get_col(vtable(df, columns = vcolumns(a = vcol_progressbar(icon = icon))))$icon, 1)
})

test_that("icons of a column replace default ones", {
  df <- data.frame(a = 1:2, b = 1:2)
  w <- vtable(df, columns = vcolumns(
    a = vcol_props(icon = icon_text("x")),
    .default_col_props = vcol_props(icon = icon_svg(svg, tooltip = "default"))
  ))
  expect_null(get_col(w, 1)$icon[[1]]$svg)
  expect_null(get_col(w, 1)$icon[[1]]$tooltip)
  expect_identical(get_col(w, 2)$icon[[1]]$tooltip$title, "default")
})

test_that("icon_image() uses a variable or an URL", {
  df <- data.frame(a = 1:2, img = c("x.png", NA))
  icon <- get_col(vtable(df, columns = vcolumns(a = vcol_props(icon = icon_image("img")))))$icon[[1]]
  expect_identical(icon$vtabler_src, "img")
  expect_null(icon$src)
  icon <- get_col(vtable(df, columns = vcolumns(a = vcol_props(icon = icon_image("https://x.org/a.png")))))$icon[[1]]
  expect_identical(icon$src, "https://x.org/a.png")
  expect_warning(vtable(df, columns = vcolumns(a = vcol_props(icon = icon_image("imgg")))), "imgg")
})

test_that("vcol_actions()", {
  df <- data.frame(a = 1:2)
  w <- vtable(df, editable = TRUE, column_filters = TRUE, columns = vcolumns(
    actions = vcol_actions(edit = icon_svg(svg), delete = icon_text("Delete"), title = "Do", header_style = list(color = "red"))
  ))
  col <- get_col(w, 2)
  expect_identical(vapply(col$icon, `[[`, "", "name"), c("edit", "delete"))
  expect_true(all(vapply(col$icon, `[[`, TRUE, "vtabler_clickable")))
  expect_identical(col$title, "Do")
  expect_identical(col$headerStyle, list(color = "red"))
  expect_false(col$sort)
  expect_null(col$editor)
  expect_null(col$vtablerFilter)
  expect_error(vcol_actions(), "at least one")
  expect_error(vcol_actions(icon_text("a")), "named")
  expect_error(vcol_actions(a = icon_text("a"), a = icon_text("b")), "unique")
})
