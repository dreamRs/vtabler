fake_session <- function(ns = "") {
  env <- new.env()
  env$messages <- list()
  env$ns <- shiny::NS(if (nzchar(ns)) ns else NULL)
  env$sendCustomMessage <- function(type, message) {
    env$messages[[length(env$messages) + 1]] <- list(type = type, message = message)
  }
  env
}

last_message <- function(session) {
  session$messages[[length(session$messages)]]
}

test_that("vtableProxy() handles module namespace", {
  session <- fake_session()
  expect_identical(vtableProxy("tab", session = session)$id, "tab")
  session <- fake_session("mod")
  expect_identical(vtableProxy("tab", session = session)$id, "mod-tab")
  expect_identical(vtableProxy("mod-tab", session = session)$id, "mod-tab")
  expect_error(vtableProxy("tab", session = NULL))
})

test_that("vtable_update_data() sends records with row ids", {
  session <- fake_session()
  vtable_update_data(vtableProxy("tab", session = session), data.frame(a = c("x", "y"), stringsAsFactors = TRUE))
  msg <- last_message(session)
  expect_identical(msg$type, "vtabler-proxy")
  expect_identical(msg$message$method, "update_data")
  expect_identical(msg$message$args$records$a, c("x", "y"))
  expect_identical(msg$message$args$records$.vtabler_rowid, 1:2)
})

test_that("vtable_sort() builds sort state", {
  session <- fake_session()
  proxy <- vtableProxy("tab", session = session)
  vtable_sort(proxy, c("a", "b"), "desc")
  args <- last_message(session)$message$args
  expect_identical(args$sortState, list(list(field = "a", order = "desc"), list(field = "b", order = "desc")))
  vtable_sort(proxy, NULL)
  expect_null(last_message(session)$message$args$sortState)
  expect_error(vtable_sort(proxy, "a", "up"))
})

test_that("vtable_filter() builds filter rules", {
  session <- fake_session()
  proxy <- vtableProxy("tab", session = session)
  vtable_filter(proxy, species = c("Adelie", "Gentoo"), filter_func = "row => row.x > 1")
  rules <- last_message(session)$message$args$filterRules
  expect_length(rules, 2)
  expect_identical(rules[[1]], list(filterKey = "species", filteredValues = list("Adelie", "Gentoo")))
  expect_identical(rules[[2]], list(filterFunc = "row => row.x > 1"))
  vtable_filter(proxy)
  expect_length(last_message(session)$message$args$filterRules, 0)
  expect_error(vtable_filter(proxy, "Adelie"))
})

test_that("vtable_select() and vtable_clear_selection()", {
  session <- fake_session()
  proxy <- vtableProxy("tab", session = session)
  vtable_select(proxy, 3)
  msg <- last_message(session)$message
  expect_identical(msg$method, "select")
  expect_identical(as.integer(msg$args$rows), 3L)
  expect_error(vtable_select(proxy, -1))
  vtable_clear_selection(proxy)
  expect_identical(last_message(session)$message$method, "clear_selection")
  expect_error(vtable_select(list(), 1))
})
