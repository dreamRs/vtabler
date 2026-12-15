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
