
#' Icons in cells and headers
#'
#' Icons to use in the `icon` (cells) and `header_icon` (header) arguments of [vcol_props()] and other
#' columns types, or in [vcol_actions()].
#'
#' @param svg SVG code of the icon: a string, or an icon created with e.g. `bsicons::bs_icon()` or
#'  `fontawesome::fa()`.
#' @param src Image to display: name of a variable of the data containing URLs (or data URIs), to have an image
#'  by row, or a single URL. No image is displayed for missing values.
#' @param text Text to display.
#' @param color Color of the text (by default blue if it is clickable, grey otherwise), or color used in place
#'  of `currentColor` in SVG code.
#' @param shape Shape of the image, `"circle"` or `"square"`.
#' @param size Size of the icon in pixels, one value or a vector with width and height. Font size for texts.
#' @param tooltip Text displayed when the mouse is over the icon.
#' @param position Position in the cell: next to the content (`"contentLeft"`, `"contentRight"`),
#'  or on a side of the cell (`"left"`, `"right"`). Default is `"contentLeft"` in cells,
#'  `"contentRight"` in headers and `"left"` in [vcol_actions()].
#' @param clickable Highlight the icon when the mouse is over it, and send clicks to the server
#'  as `input$<outputId>_icon_click`: a list with `row` (index in the original data, `NULL` in headers),
#'  `field` (the variable) and `name` (name of the icon).
#' @param name Name of the icon, sent when it is clicked. By default, its name in the list of icons
#'  or `"icon"`.
#' @param ... Other properties of the icon, see [online documentation](https://visactor.io/vtable/option/ListTable-columns-text#icon),
#'  e.g. `visibleTime = "mouseenter_cell"` to display the icon only when the mouse is over the cell.
#'
#' @return An object that can be used in [vcol_props()] and [vcol_actions()].
#' @export
#'
#' @name icons
#'
#' @examples
#' circle <- '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
#'   <circle cx="12" cy="12" r="10" fill="currentColor"/>
#' </svg>'
#'
#' vtable(
#'   data.frame(name = c("A", "B"), value = 1:2),
#'   columns = vcolumns(
#'     name = vcol_props(icon = icon_svg(circle, color = "#5470c6", size = 12)),
#'     value = vcol_props(header_icon = icon_text("?", tooltip = "Number of items"))
#'   )
#' )
#'
#' # An image by row: src is a variable of the data
#' users <- data.frame(
#'   user = c("dreamRs", "rstudio"),
#'   avatar = c("https://github.com/dreamRs.png", "https://github.com/rstudio.png")
#' )
#' vtable(
#'   users,
#'   columns = vcolumns(
#'     user = vcol_props(icon = icon_image("avatar", shape = "circle"), width = 200),
#'     .include_all_columns = FALSE
#'   )
#' )
icon_svg <- function(svg,
                     color = NULL,
                     size = 20,
                     tooltip = NULL,
                     position = NULL,
                     clickable = FALSE,
                     name = NULL,
                     ...) {
  svg <- paste(as.character(svg), collapse = "")
  stopifnot("'svg' must be SVG code." = grepl("<svg", svg, fixed = TRUE))
  size <- icon_size(size)
  new_icon(
    type = "svg",
    svg = prepare_svg(svg, size = size, color = color),
    width = size[1], height = size[2],
    tooltip = tooltip, position = position, clickable = clickable, name = name,
    ...
  )
}

#' @export
#' @rdname icons
icon_image <- function(src,
                       shape = c("square", "circle"),
                       size = 28,
                       tooltip = NULL,
                       position = NULL,
                       clickable = FALSE,
                       name = NULL,
                       ...) {
  stopifnot("'src' must be a single character string." = is.character(src) && length(src) == 1 && !is.na(src))
  size <- icon_size(size)
  new_icon(
    type = "image",
    src = src,
    shape = match.arg(shape),
    width = size[1], height = size[2],
    tooltip = tooltip, position = position, clickable = clickable, name = name,
    ...
  )
}

#' @export
#' @rdname icons
icon_text <- function(text,
                      color = NULL,
                      size = 14,
                      tooltip = NULL,
                      position = NULL,
                      clickable = FALSE,
                      name = NULL,
                      ...) {
  new_icon(
    type = "text",
    content = as.character(text),
    style = dropNulls(list(fill = color, fontSize = size)),
    tooltip = tooltip, position = position, clickable = clickable, name = name,
    ...
  )
}

new_icon <- function(type, ..., tooltip, position, clickable, name) {
  if (!is.null(position))
    position <- match.arg(position, c("contentLeft", "contentRight", "left", "right"))
  icon <- modifyList(
    dropNulls(list(
      type = type,
      name = name,
      positionType = position,
      tooltip = if (!is.null(tooltip)) list(title = tooltip, placement = "bottom")
    )),
    list(...)
  )
  icon$vtabler_clickable <- isTRUE(clickable)
  structure(icon, class = c("vtabler_icon", "list"))
}

icon_size <- function(size) {
  stopifnot("'size' must be one or two numbers." = is.numeric(size) && length(size) %in% 1:2)
  rep_len(size, 2)
}

# Icons are drawn as images: SVG code must have a namespace and a size,
# and does not inherit a color from the page
prepare_svg <- function(svg, size, color = NULL) {
  root <- regmatches(svg, regexpr("<svg[^>]*>", svg))
  new_root <- root
  if (!grepl("xmlns=", root, fixed = TRUE))
    new_root <- sub("<svg", "<svg xmlns=\"http://www.w3.org/2000/svg\"", new_root, fixed = TRUE)
  # the size can be changed only with a viewBox
  if (grepl("viewBox=", root, fixed = TRUE)) {
    new_root <- gsub("\\s(width|height)=(\"[^\"]*\"|'[^']*')", "", new_root)
    new_root <- gsub("([\"';])\\s*(width|height)\\s*:[^;\"']*;?", "\\1", new_root)
    new_root <- gsub("([\"';])\\s*(width|height)\\s*:[^;\"']*;?", "\\1", new_root)
    new_root <- sub("<svg", sprintf("<svg width=\"%s\" height=\"%s\"", size[1], size[2]), new_root, fixed = TRUE)
  }
  svg <- sub(root, new_root, svg, fixed = TRUE)
  if (!is.null(color))
    svg <- gsub("currentColor", color, svg, fixed = TRUE)
  svg
}


#' Actions column
#'
#' A column of clickable icons, e.g. to edit or delete a row.
#'
#' @param ... Named icons, see [icon_svg()]. Names are sent to the server when icons are clicked.
#'  Other named arguments are properties of the column, see [vcol_props()].
#' @param title Header name.
#' @param width Width of the column, by default it depends on the size of icons.
#'
#' @details
#' Clicks are sent to the server as `input$<outputId>_icon_click`, a list with `row` (index in the original data),
#' `field` (name of the column) and `name` (name of the icon).
#'
#' The column does not have to be in the data. It is not editable, and is not exported.
#'
#' @return A named `list` that can be used in [vcolumns()].
#' @export
#'
#' @family columns types
#'
#' @examples
#' vtable(
#'   data.frame(name = c("A", "B"), value = 1:2),
#'   columns = vcolumns(
#'     actions = vcol_actions(
#'       edit = icon_text("Edit", color = "#1c7ed6"),
#'       delete = icon_text("Delete", color = "#e03131")
#'     )
#'   )
#' )
#'
#' if (interactive()) {
#'   library(shiny)
#'
#'   ui <- fluidPage(vtableOutput("table"))
#'
#'   server <- function(input, output, session) {
#'     rv <- reactiveValues(data = data.frame(name = LETTERS[1:5], value = 1:5))
#'
#'     output$table <- renderVtable({
#'       vtable(
#'         isolate(rv$data),
#'         columns = vcolumns(
#'           actions = vcol_actions(delete = icon_text("Delete", color = "#e03131"))
#'         )
#'       )
#'     })
#'
#'     observeEvent(input$table_icon_click, {
#'       click <- input$table_icon_click
#'       if (click$name == "delete") {
#'         rv$data <- rv$data[-click$row, ]
#'         vtable_delete_rows(vtableProxy("table"), click$row)
#'       }
#'     })
#'   }
#'
#'   shinyApp(ui, server)
#' }
vcol_actions <- function(..., title = NULL, width = NULL) {
  args <- list2(...)
  is_icon <- vapply(args, inherits, logical(1), what = "vtabler_icon")
  icons <- args[is_icon]
  stopifnot(
    "vcol_actions: at least one icon is required, see `icon_svg()`." = length(icons) > 0,
    "vcol_actions: all icons must be named." = is_named(icons),
    "vcol_actions: names of icons must be unique." = !anyDuplicated(names(icons))
  )
  icons <- lapply(icons, function(icon) {
    icon$vtabler_clickable <- TRUE
    icon$positionType <- icon$positionType %||% "left"
    icon
  })
  if (is.null(width)) {
    widths <- vapply(icons, function(icon) {
      # approximate width of a text
      icon$width %||% (nchar(icon$content) * icon$style$fontSize * 0.6)
    }, numeric(1))
    width <- max(100, ceiling(sum(widths + 12)) + 36)
  }
  modifyList(
    list(sort = FALSE, icon = icons, vtablerActions = TRUE),
    do.call(vcol_props, c(list(title = title, width = width), args[!is_icon]))
  )
}


# Icons of a column: a list of icons for VTable.
# Strings (names of icons registered in VTable) and JavaScript functions are not changed.
process_icons <- function(icons, data, header = FALSE) {
  if (is.null(icons) || is.character(icons))
    return(icons)
  if (inherits(icons, "vtabler_icon") || !is.null(icons$type))
    icons <- list(icons)
  icon_names <- names(icons) %||% rep("", length(icons))
  icons <- lapply(seq_along(icons), function(i) {
    icon <- icons[[i]]
    if (!inherits(icon, "vtabler_icon"))
      return(icon)
    icon <- unclass(icon)
    icon$name <- if (nzchar(icon_names[i])) icon_names[i] else icon$name %||% paste0("icon", if (i > 1) i)
    icon$positionType <- icon$positionType %||% (if (header) "contentRight" else "contentLeft")
    margins <- switch(
      icon$positionType,
      contentLeft = list(marginLeft = 0, marginRight = 8),
      contentRight = list(marginLeft = 8, marginRight = 0),
      list(marginLeft = 6, marginRight = 6)
    )
    icon <- modifyList(margins, icon)
    if (identical(icon$type, "text")) {
      icon$style <- modifyList(
        list(fill = if (icon$vtabler_clickable) "#1C7ED6" else "#6C757D", underline = 0),
        icon$style
      )
      icon <- modifyList(list(cursor = "default"), icon)
    }
    if (icon$vtabler_clickable) {
      if (is.null(icon$cursor) || identical(icon$type, "text"))
        icon$cursor <- "pointer"
      if (!is.null(icon$width))
        icon <- modifyList(
          list(hover = list(width = icon$width + 6, height = icon$height + 6, bgColor = "rgba(101, 117, 168, 0.15)")),
          icon
        )
    }
    if (identical(icon$type, "image") && !header && icon$src %in% names(data)) {
      icon$vtabler_src <- icon$src
      icon$src <- NULL
    } else if (identical(icon$type, "image") && !grepl("[/:.]", icon$src)) {
      warning("icon_image: '", icon$src, "' is not a variable of the data", if (header) " (or used in a header)", ", nor a URL.", call. = FALSE)
    }
    icon
  })
  icons
}
