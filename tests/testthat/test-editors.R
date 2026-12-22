df <- data.frame(
  chr = c("a", "b"),
  fct = factor(c("x", "y"), levels = c("x", "y", "z")),
  num = c(1.5, 2),
  int = 1:2,
  lgl = c(TRUE, NA),
  date = as.Date(c("2025-01-01", "2025-06-30")),
  time = as.POSIXct(c("2025-01-01 10:00:00", "2025-01-02 10:00:00"), tz = "UTC"),
  stringsAsFactors = FALSE
)

get_editor <- function(cols, field) {
  for (col in flatten_columns(cols)) if (identical(col$field, field)) return(col$editor)
  NULL
}

test_that("editor helpers", {
  expect_s3_class(editor_input(), "vtabler_editor")
  expect_identical(editor_input()$vtabler_editor, "input")
  expect_identical(editor_textarea()$vtabler_editor, "textarea")
  expect_identical(editor_date(validate = "v => true")$validate, "v => true")
  expect_identical(as.character(editor_list(c(1, 2))$values), c("1", "2"))
  expect_null(editor_list()$values)
  expect_error(editor_input(validate = TRUE))
  expect_error(vcol_props(editor = "input"))
  expect_output(print(editor_list()), "list")
})

test_that("editable = TRUE sets editors according to column types", {
  w <- vtable(df, editable = TRUE, selection = "checkbox")
  cols <- w$x$specs$columns
  expect_null(get_editor(cols, ".vtabler_selection"))
  expect_identical(get_editor(cols, "chr")$vtabler_editor, "input")
  expect_identical(get_editor(cols, "num")$vtabler_editor, "input")
  expect_identical(get_editor(cols, "int")$vtabler_editor, "input")
  expect_identical(get_editor(cols, "fct")$vtabler_editor, "list")
  expect_identical(as.character(get_editor(cols, "fct")$values), c("x", "y", "z"))
  expect_identical(as.character(get_editor(cols, "lgl")$values), c("TRUE", "FALSE"))
  expect_identical(get_editor(cols, "date")$vtabler_editor, "date")
  expect_null(get_editor(cols, "time"))
  expect_false(inherits(get_editor(cols, "chr"), "vtabler_editor"))
  expect_identical(w$x$specs$editCellTrigger, "doubleclick")
  expect_true(w$x$specs$keyboardOptions$editCellOnEnter)
  expect_identical(w$x$fieldTypes$fct, "factor")
  expect_identical(w$x$fieldTypes$int, "integer")
  expect_identical(w$x$fieldTypes$time, "datetime")
})

test_that("editors on some columns only, with groups and special cell types", {
  w <- vtable(df, columns = vcolumns(num = vcol_props(editor = editor_input()), .groups = list(G = c("num", "int"))))
  cols <- w$x$specs$columns
  expect_identical(get_editor(cols, "num")$vtabler_editor, "input")
  expect_null(get_editor(cols, "int"))
  expect_identical(w$x$specs$editCellTrigger, "doubleclick")

  w <- vtable(df, editable = TRUE, columns = vcolumns(lgl = vcol_checkbox()))
  expect_null(get_editor(w$x$specs$columns, "lgl"))

  # list editor without values: values from data
  w <- vtable(df, columns = vcolumns(chr = vcol_props(editor = editor_list())))
  expect_identical(as.character(get_editor(w$x$specs$columns, "chr")$values), c("a", "b"))
})

test_that("no editing options without editors", {
  w <- vtable(df)
  expect_null(w$x$specs$editCellTrigger)
  expect_null(w$x$specs$keyboardOptions)
  expect_identical(w$x$fieldTypes$num, "numeric")
  expect_false(w$x$undo)
  w <- vtable(df, editable = TRUE, edit_trigger = c("click", "keydown"), keyboardOptions = list(copySelected = FALSE))
  expect_identical(w$x$specs$editCellTrigger, c("click", "keydown"))
  expect_identical(w$x$specs$keyboardOptions, list(copySelected = FALSE))
  expect_error(vtable(df, editable = TRUE, edit_trigger = "hover"))
})

test_that("excel_keyboard adds keydown to edit_trigger, only for editable tables", {
  w <- vtable(df, editable = TRUE, excel_keyboard = TRUE)
  expect_true(w$x$excelKeyboard)
  expect_identical(w$x$specs$editCellTrigger, c("doubleclick", "keydown"))
  w <- vtable(df, editable = TRUE, edit_trigger = "keydown", excel_keyboard = TRUE)
  expect_identical(w$x$specs$editCellTrigger, "keydown")
  w <- vtable(df, excel_keyboard = TRUE)
  expect_false(w$x$excelKeyboard)
  expect_null(w$x$specs$editCellTrigger)
  expect_false(vtable(df, editable = TRUE)$x$excelKeyboard)
})

test_that("vtable_edit_data() converts values to column types", {
  edit <- list(
    row = c(1, 2, 1, 2, 2, 1, 2, 1),
    field = c("chr", "fct", "num", "int", "lgl", "date", "time", "num"),
    value = list("new", "z", "3,5", 7, "FALSE", "2025-12-24", "2025-03-01T08:00:00", NULL),
    old = list("a", "y", 1.5, 2, NULL, "2025-01-01", "2025-01-02T10:00:00Z", 1.5)
  )
  res <- vtable_edit_data(df, edit)
  expect_identical(res$chr, c("new", "b"))
  expect_identical(as.character(res$fct), c("x", "z"))
  expect_identical(levels(res$fct), c("x", "y", "z"))
  expect_identical(res$num, c(NA, 2))
  expect_identical(res$int, c(1L, 7L))
  expect_identical(res$lgl, c(TRUE, FALSE))
  expect_identical(res$date, as.Date(c("2025-12-24", "2025-06-30")))
  expect_equal(res$time[2], as.POSIXct("2025-03-01 08:00:00", tz = "UTC"))
  expect_identical(attr(res$time, "tzone"), "UTC")

  # vectors (as sent by Shiny when values have the same type)
  res <- vtable_edit_data(df, list(row = 1:2, field = "num", value = c(10, 20)))
  expect_identical(res$num, c(10, 20))

  # new factor level
  res <- vtable_edit_data(df, list(row = 1, field = "fct", value = "w"))
  expect_identical(levels(res$fct), c("x", "y", "z", "w"))

  expect_identical(vtable_edit_data(df, NULL), df)
  expect_warning(vtable_edit_data(df, list(row = 1, field = "nope", value = 1)), "nope")
  expect_warning(vtable_edit_data(df, list(row = 5, field = "num", value = 1)), "row 5")
})

test_that("vtable_edit_data() applies edits in order, by variable", {
  # several edits of the same cell: the last one wins
  res <- vtable_edit_data(df, list(row = c(1, 1, 2), field = "num", value = list(5, NULL, 8)))
  expect_identical(res$num, c(NA, 8))
  res <- vtable_edit_data(df, list(row = c(1, 1), field = "num", value = list(NULL, 5)))
  expect_identical(res$num, c(5, 2))
  # new factor levels added in order of appearance
  res <- vtable_edit_data(df, list(row = c(1, 2), field = "fct", value = c("b", "a")))
  expect_identical(levels(res$fct), c("x", "y", "z", "b", "a"))
  # invalid edits are skipped, others applied
  expect_warning(
    res <- vtable_edit_data(df, list(row = c(1, 9), field = c("int", "int"), value = c(4, 5))),
    "row 9"
  )
  expect_identical(res$int, c(4L, 2L))
  # many edits on a large data.frame
  big <- data.frame(x = as.numeric(seq_len(1e5)), y = letters[1 + seq_len(1e5) %% 26])
  rows <- sample(nrow(big), 1000)
  res <- vtable_edit_data(big, list(row = rows, field = rep(c("x", "y"), 500), value = as.list(rep(c("0", "zz"), 500))))
  expect_true(all(res$x[rows[c(TRUE, FALSE)]] == 0))
  expect_true(all(res$y[rows[c(FALSE, TRUE)]] == "zz"))
  expect_identical(sum(res$x == 0), 500L)
})

test_that("vtable_update_cells() sends values", {
  session <- fake_session()
  proxy <- vtableProxy("tab", session = session)
  vtable_update_cells(proxy, c(1, 3), "num", c(10, NA))
  args <- session$messages[[1]]$message$args
  expect_identical(session$messages[[1]]$message$method, "update_cells")
  expect_identical(as.integer(args$rows), c(1L, 3L))
  expect_identical(as.character(args$field), c("num", "num"))
  expect_identical(args$values, list(10, NULL))
  vtable_update_cells(proxy, 2, "date", as.Date("2025-01-31"))
  expect_identical(session$messages[[2]]$message$args$values, list("2025-01-31"))
  expect_error(vtable_update_cells(proxy, 0, "num", 1))
})

test_that("parse_datetime() handles ISO 8601", {
  expect_equal(parse_datetime("2025-03-01T08:00:00Z", tz = "Europe/Paris"), as.POSIXct("2025-03-01 09:00:00", tz = "Europe/Paris"))
  expect_equal(parse_datetime("2025-03-01 08:00", tz = "UTC"), as.POSIXct("2025-03-01 08:00:00", tz = "UTC"))
  expect_identical(attr(parse_datetime("2025-03-01T08:00:00Z", tz = "Europe/Paris"), "tzone"), "Europe/Paris")
})
