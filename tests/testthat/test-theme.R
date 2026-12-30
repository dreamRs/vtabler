test_that("vtable_theme() stores base, parameters and raw properties", {
  th <- vtable_theme("dark", accent = "#FFC107", font_size = 13, frameStyle = list(cornerRadius = 8))
  expect_s3_class(th, "vtabler_theme")
  expect_identical(th$vtabler_theme, "dark")
  expect_identical(th$params, list(fontSize = 13, accent = "#FFC107"))
  expect_identical(th$theme, list(frameStyle = list(cornerRadius = 8)))
  expect_identical(vtable_theme()$vtabler_theme, "default")
  expect_length(vtable_theme("bootstrap")$params, 0)
  expect_identical(vtable_theme(stripe_color = NA)$params$stripeColor, "none")
  expect_error(vtable_theme("solarized"))
  expect_error(vtable_theme(list(a = 1)))
  expect_output(print(th), "dark")
})

test_that("process_theme() handles all theme formats", {
  expect_null(process_theme(NULL))
  expect_identical(process_theme("Dark"), "dark")
  expect_identical(process_theme(list(defaultStyle = list(color = "red"))), list(defaultStyle = list(color = "red")))
  expect_false(inherits(process_theme(vtable_theme()), "vtabler_theme"))
  expect_error(process_theme(c("dark", "arco")))
  expect_error(process_theme(1))
})

test_that("vtable() uses theme argument and global option", {
  df <- data.frame(a = 1:2)
  expect_identical(vtable(df, theme = "bootstrap")$x$specs$theme, "bootstrap")
  expect_identical(vtable(df, theme = vtable_theme("arco"))$x$specs$theme$vtabler_theme, "arco")
  skip_if_not_installed("withr")
  withr::with_options(list(vtabler.theme = vtable_theme("dark")), {
    expect_identical(vtable(df)$x$specs$theme$vtabler_theme, "dark")
    expect_identical(vtable(df, theme = "simplify")$x$specs$theme, "simplify")
  })
  expect_null(vtable(df)$x$specs$theme)
})

test_that("vtable_update_theme() sends theme", {
  session <- fake_session()
  vtable_update_theme(vtableProxy("tab", session = session), vtable_theme("bootstrap", accent = "red"))
  msg <- session$messages[[1]]$message
  expect_identical(msg$method, "update_theme")
  expect_identical(msg$args$theme$vtabler_theme, "bootstrap")
  expect_identical(msg$args$theme$params$accent, "red")
})
