test_that("vtable_context_menu() builds items with labels", {
  menu <- vtable_context_menu()
  expect_s3_class(menu, "vtabler_context_menu")
  keys <- vapply(menu$items, function(i) if (is.list(i)) i$key else i, character(1))
  expect_identical(keys[1:3], c("copy", "cut", "paste"))
  expect_true("---" %in% keys)
  expect_identical(menu$items[[1]]$label, "Copy")

  menu <- vtable_context_menu(
    items = c("copy", "export_csv"),
    labels = c(copy = "Copier"),
    custom = c(details = "Show details"),
    filename = "x",
    formatted = TRUE
  )
  expect_identical(menu$items[[1]]$label, "Copier")
  expect_identical(menu$items[[2]]$label, "Export to CSV")
  expect_identical(menu$items[[3]], "---")
  expect_identical(menu$items[[4]], list(key = "details", label = "Show details", custom = TRUE))
  expect_identical(menu$export, list(filename = "x", formatted = TRUE, escapeFormulas = FALSE))

  expect_error(vtable_context_menu(items = "print"))
  expect_error(vtable_context_menu(custom = c(copy = "Copy again")))
  expect_error(vtable_context_menu(custom = "Unnamed"))
  expect_output(print(menu), "Copier")
})

test_that("context menu, undo and Excel dependency in vtable()", {
  df <- data.frame(x = 1:2)
  w <- vtable(df, editable = TRUE, context_menu = vtable_context_menu(items = c("copy", "export_excel")))
  expect_true(w$x$undo)
  expect_length(w$x$contextMenu$items, 2)
  expect_identical(w$x$export$filename, "table")
  deps <- vapply(w$dependencies, `[[`, character(1), "name")
  expect_true("vtabler-excel" %in% deps)

  w <- vtable(df, editable = TRUE, undo = FALSE, context_menu = vtable_context_menu(items = "copy"))
  expect_false(w$x$undo)
  expect_null(w$dependencies)

  w <- vtable(df, export_excel = TRUE)
  expect_true("vtabler-excel" %in% vapply(w$dependencies, `[[`, character(1), "name"))
  expect_true(file.exists(system.file("htmlwidgets/lib/vtabler-excel/vtabler-excel.js", package = "vtabler")))

  expect_error(vtable(df, context_menu = list(items = "copy")))
})

test_that("export, undo and redo proxies", {
  session <- fake_session()
  proxy <- vtableProxy("tab", session = session)
  vtable_export(proxy, "xlsx", filename = "data", formatted = TRUE)
  args <- session$messages[[1]]$message$args
  expect_identical(session$messages[[1]]$message$method, "export")
  expect_identical(args$format, "xlsx")
  expect_identical(args$filename, "data.xlsx")
  expect_true(args$formatted)
  vtable_export(proxy, sep = ";")
  expect_identical(session$messages[[2]]$message$args$filename, "table.csv")
  expect_identical(session$messages[[2]]$message$args$sep, ";")
  expect_error(vtable_export(proxy, "pdf"))
  vtable_undo(proxy)
  vtable_redo(proxy)
  expect_identical(session$messages[[3]]$message$method, "undo")
  expect_identical(session$messages[[4]]$message$method, "redo")
})

test_that("vtable_rows_data() applies rows added or deleted", {
  df <- data.frame(x = 1:3, y = factor(c("a", "b", "c")), d = as.Date("2025-01-01") + 0:2)
  res <- vtable_rows_data(df, list(action = "add", position = 2, n = 1))
  expect_identical(nrow(res), 4L)
  expect_identical(res$x, c(1L, NA, 2L, 3L))
  expect_true(is.factor(res$y))
  expect_s3_class(res$d, "Date")
  expect_identical(rownames(res), as.character(1:4))
  res <- vtable_rows_data(df, list(action = "add", position = 4, n = 2))
  expect_identical(res$x, c(1:3, NA, NA))
  res <- vtable_rows_data(df, list(action = "delete", rows = list(1, 3)))
  expect_identical(res$x, 2L)
  expect_identical(vtable_rows_data(df, NULL), df)
  expect_identical(vtable_rows_data(df, list(action = "delete", rows = 10)), df)
  expect_warning(vtable_rows_data(df, list(action = "move")), "move")
})
