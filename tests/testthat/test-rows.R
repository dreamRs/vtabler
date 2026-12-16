test_that("vtable_add_rows() and vtable_delete_rows() send messages", {
  session <- fake_session()
  proxy <- vtableProxy("tab", session = session)
  vtable_add_rows(proxy, data.frame(x = factor("a"), y = 1))
  msg <- session$messages[[1]]$message
  expect_identical(msg$method, "add_rows")
  expect_identical(msg$args$records$x, "a")
  expect_null(msg$args$position)
  vtable_add_rows(proxy, data.frame(x = "b", y = 2), position = 2)
  expect_identical(session$messages[[2]]$message$args$position, 2L)
  expect_error(vtable_add_rows(proxy, data.frame(x = 1), position = 0))
  vtable_delete_rows(proxy, c(3, 1, 3))
  msg <- session$messages[[3]]$message
  expect_identical(msg$method, "delete_rows")
  expect_identical(as.integer(msg$args$rows), c(3L, 1L))
  expect_error(vtable_delete_rows(proxy, NA))
})

test_that("insert_rows() inserts at position", {
  df <- data.frame(x = 1:3, y = c("a", "b", "c"))
  new <- data.frame(y = "z", x = 10L)
  expect_identical(insert_rows(df, new)$x, c(1L, 2L, 3L, 10L))
  expect_identical(insert_rows(df, new, position = 1)$x, c(10L, 1L, 2L, 3L))
  expect_identical(insert_rows(df, new, position = 2)$y, c("a", "z", "b", "c"))
  expect_identical(insert_rows(df, new, position = 10)$x, c(1L, 2L, 3L, 10L))
  expect_identical(rownames(insert_rows(df, new, position = 2)), as.character(1:4))
})

test_that("paste and fill handle options", {
  df <- data.frame(x = 1:2)
  w <- vtable(df, editable = TRUE)
  expect_true(w$x$specs$keyboardOptions$pasteValueToCell)
  expect_null(w$x$specs$excelOptions)
  w <- vtable(df, editable = TRUE, paste = FALSE, fill_handle = TRUE)
  expect_false(w$x$specs$keyboardOptions$pasteValueToCell)
  expect_identical(w$x$specs$excelOptions, list(fillHandle = TRUE))
  expect_null(vtable(df, fill_handle = TRUE)$x$specs$excelOptions)
})
