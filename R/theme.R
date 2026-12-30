
#' Customize table theme
#'
#' Create a theme from a built-in VTable theme, or from the Bootstrap theme of the page,
#' and modify colors, fonts and borders. Use the result in the `theme` argument of [vtable()],
#' with [vtable_update_theme()] in Shiny, or set it for all tables with
#' `options(vtabler.theme = vtable_theme(...))`.
#'
#' @param base Base theme: `"default"`, `"arco"`, `"bright"`, `"dark"`, `"simplify"`,
#'  or `"bootstrap"` to use colors and font of the page. With `"bootstrap"`, colors are read
#'  from Bootstrap CSS variables (`--bs-body-bg`, `--bs-body-color`, `--bs-primary`, ...),
#'  so it works with [bslib](https://rstudio.github.io/bslib/) themes in Shiny, R Markdown
#'  and Quarto, and the table follows dark mode toggles (e.g. `bslib::input_dark_mode()`).
#' @param font_family,font_size Font family and size (in pixels) of the table.
#' @param color Text color.
#' @param bg_color Background color of body cells.
#' @param stripe_color Background color of every other row in the body. Use `NA` to remove stripes.
#' @param header_color,header_bg_color Text and background colors of header cells.
#' @param border_color Color of cells borders and of the table frame.
#' @param accent Color used for selection, hover, checkboxes and radio buttons.
#' @param ... Other theme properties, merged with the base theme,
#'  see [online documentation](https://visactor.io/vtable/option/ListTable#theme),
#'  e.g. `frameStyle = list(cornerRadius = 8)`.
#'
#' @note Colors of sort and group icons are shared by all tables of a page in VTable:
#'  if several tables with different header colors are displayed together, icons use
#'  the colors of the last table rendered.
#'
#' @return An object of class `"vtabler_theme"`.
#' @export
#'
#' @importFrom rlang list2
#'
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
#' library(palmerpenguins)
#'
#' vtable(
#'   penguins,
#'   theme = vtable_theme(
#'     header_bg_color = "#112446",
#'     header_color = "#FFF",
#'     stripe_color = "#F4F6FA",
#'     accent = "#E8590C",
#'     font_family = "Georgia, serif"
#'   )
#' )
#'
#' # Start from the dark theme
#' vtable(penguins, theme = vtable_theme("dark", accent = "#FFC107"))
#'
#' # Use Bootstrap theme from the page (e.g. defined with bslib)
#' if (interactive()) {
#'   library(shiny)
#'   library(bslib)
#'
#'   ui <- page_fillable(
#'     theme = bs_theme(preset = "minty"),
#'     input_dark_mode(),
#'     vtableOutput("table")
#'   )
#'   server <- function(input, output, session) {
#'     output$table <- renderVtable({
#'       vtable(penguins, theme = vtable_theme("bootstrap"))
#'     })
#'   }
#'   shinyApp(ui, server)
#' }
vtable_theme <- function(base = c("default", "arco", "bright", "dark", "simplify", "bootstrap"),
                         font_family = NULL,
                         font_size = NULL,
                         color = NULL,
                         bg_color = NULL,
                         stripe_color = NULL,
                         header_color = NULL,
                         header_bg_color = NULL,
                         border_color = NULL,
                         accent = NULL,
                         ...) {
  base <- match.arg(base)
  extra <- list2(...)
  if (length(extra) > 0)
    stopifnot("All elements in '...' must be named." = is_named(extra))
  structure(
    list(
      vtabler_theme = base,
      params = dropNulls(list(
        fontFamily = font_family,
        fontSize = font_size,
        color = color,
        bgColor = bg_color,
        stripeColor = if (!is.null(stripe_color) && is.na(stripe_color)) "none" else stripe_color,
        headerColor = header_color,
        headerBgColor = header_bg_color,
        borderColor = border_color,
        accent = accent
      )),
      theme = extra
    ),
    class = "vtabler_theme"
  )
}

#' @export
print.vtabler_theme <- function(x, ...) {
  cat("<vtabler theme: based on", x$vtabler_theme, ">\n")
  if (length(x$params) > 0)
    str(x$params, no.list = TRUE)
  if (length(x$theme) > 0) {
    cat("Other properties:\n")
    str(x$theme, no.list = TRUE)
  }
  invisible(x)
}


#' Update theme of a vtable
#'
#' @param proxy A proxy created with [vtableProxy()].
#' @param theme Name of a built-in theme or a theme created with [vtable_theme()].
#'
#' @return The `proxy` object, invisibly.
#' @export
#'
#' @family vtable proxy
vtable_update_theme <- function(proxy, theme) {
  call_proxy(proxy, "update_theme", theme = process_theme(theme))
}


process_theme <- function(theme) {
  if (is.null(theme))
    return(NULL)
  if (inherits(theme, "vtabler_theme"))
    return(unclass(theme))
  if (is.character(theme)) {
    stopifnot("'theme' must be a single character string." = length(theme) == 1)
    return(tolower(theme))
  }
  if (is.list(theme))
    return(theme)
  stop("'theme' must be a character string, a list or created with `vtable_theme()`.", call. = FALSE)
}
