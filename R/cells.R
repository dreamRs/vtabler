
#' Progress bar column
#'
#' Display numeric values as horizontal bars.
#'
#' @inheritParams vcol_props
#' @param min,max Minimum and maximum values of the bar. If `max` is `NULL` (default),
#'  the maximum of the column is used.
#' @param bar_type Type of bar: `"default"`, `"negative"` (bars start from an axis at zero)
#'  or `"negative_no_axis"`.
#' @param bar_color Color of the bar.
#' @param bar_bg_color Background color of the bar.
#' @param bar_height Height of the bar (in pixels or as a percentage of cell height, e.g. `"50%"`).
#' @param show_bar Display the bar, if `FALSE` only the value is displayed.
#' @param style Other style properties, see [online documentation](https://visactor.io/vtable/option/ListTable-columns-progressbar#style).
#'
#' @return A named `list` that can be used in [vcolumns()].
#' @export
#'
#' @family columns types
#'
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
#' library(palmerpenguins)
#'
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     body_mass_g = vcol_progressbar(title = "Body mass", bar_color = "#5470c6")
#'   )
#' )
vcol_progressbar <- function(title = NULL,
                             min = 0,
                             max = NULL,
                             bar_type = c("default", "negative", "negative_no_axis"),
                             bar_color = NULL,
                             bar_bg_color = NULL,
                             bar_height = NULL,
                             show_bar = TRUE,
                             style = list(),
                             ...) {
  args <- old_names(list2(...))
  bar_type <- match.arg(bar_type)
  style <- c(
    dropNulls(list(
      barColor = bar_color,
      barBgColor = bar_bg_color,
      barHeight = bar_height,
      showBar = show_bar
    )),
    style
  )
  col_type_props(
    list(cellType = "progressbar", min = min, max = max, barType = bar_type, style = style),
    title = title,
    args
  )
}


#' Sparkline column
#'
#' Display a small line chart in each cell. Data must be a list-column of numeric vectors.
#'
#' @inheritParams vcol_props
#' @param color Color of the line.
#' @param line_width Width of the line.
#' @param smooth Draw a smooth line.
#' @param points Points to display: `"none"`, `"all"` or `"isolatedPoint"`
#'  (points without neighbours, e.g. surrounded by `NA`).
#' @param domain Range of the y-axis, a numeric vector of length 2. If `NULL` (default),
#'  each sparkline uses its own range; use `range(unlist(data$var), na.rm = TRUE)` to
#'  share the same scale across rows.
#' @param spec Other properties of the sparkline, see [online documentation](https://visactor.io/vtable/option/ListTable-columns-sparkline#sparklineSpec).
#'
#' @return A named `list` that can be used in [vcolumns()].
#' @export
#'
#' @family columns types
#'
#' @examples
#' data <- data.frame(
#'   name = c("A", "B", "C"),
#'   trend = I(list(c(1, 3, 2, 5, 4), c(5, 4, 3, 2, 1), c(2, 2, 3, 3, 4)))
#' )
#' vtable(
#'   data,
#'   columns = vcolumns(
#'     trend = vcol_sparkline(title = "Trend", color = "#91cc75", width = 150)
#'   )
#' )
vcol_sparkline <- function(title = NULL,
                           color = NULL,
                           line_width = 2,
                           smooth = FALSE,
                           points = c("none", "all", "isolatedPoint"),
                           domain = NULL,
                           spec = list(),
                           ...) {
  args <- old_names(list2(...))
  points <- match.arg(points)
  sparkline_spec <- list(
    type = "line",
    xField = "x",
    yField = if (is.null(domain)) "y" else list(field = "y", domain = as.numeric(domain)),
    smooth = smooth,
    pointShowRule = points,
    line = list(style = dropNulls(list(stroke = color, strokeWidth = line_width)))
  )
  if (!is.null(color))
    sparkline_spec$point <- list(style = list(stroke = color, fill = color))
  col_type_props(
    list(cellType = "sparkline", sparklineSpec = modifyList(sparkline_spec, spec), sort = FALSE),
    title = title,
    args
  )
}


#' Link column
#'
#' Display values as clickable links.
#'
#' @inheritParams vcol_props
#' @param template A template to build URLs from values of the record, with variables
#'  between braces, e.g. `"https://en.wikipedia.org/wiki/{species}_penguin"`.
#'  Values are encoded (e.g. spaces and `&`), except for a variable at the beginning of the template,
#'  which can be a complete URL. Links are opened only for `http`, `https`, `mailto`, `tel` and `ftp` URLs.
#'  If `NULL` (default), values of the column are used as URLs.
#' @param target Where to open the link, passed to `window.open()`, default `"_blank"`
#'  (a new tab).
#'
#' @return A named `list` that can be used in [vcolumns()].
#' @export
#'
#' @family columns types
#'
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
#' library(palmerpenguins)
#'
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     species = vcol_link(template = "https://en.wikipedia.org/wiki/{species}_penguin")
#'   )
#' )
vcol_link <- function(title = NULL,
                      template = NULL,
                      target = "_blank",
                      ...) {
  args <- old_names(list2(...))
  col_type_props(
    list(
      cellType = "link",
      linkJump = TRUE,
      linkDetect = is.null(template),
      templateLink = template,
      linkTarget = target
    ),
    title = title,
    args
  )
}


#' Image column
#'
#' Display images from URLs (or data URIs) in the column.
#'
#' @inheritParams vcol_props
#' @param keep_aspect_ratio Keep the aspect ratio of images.
#' @param image_auto_sizing Adjust cell size to the size of images.
#' @param click_to_preview Display a larger version of the image when clicked.
#'
#' @return A named `list` that can be used in [vcolumns()].
#' @export
#'
#' @family columns types
#'
#' @examples
#' data <- data.frame(
#'   name = c("R", "Shiny"),
#'   logo = c(
#'     "https://www.r-project.org/logo/Rlogo.png",
#'     "https://raw.githubusercontent.com/rstudio/shiny/main/man/figures/logo.png"
#'   )
#' )
#' vtable(
#'   data,
#'   columns = vcolumns(logo = vcol_image(title = "Logo")),
#'   default_row_height = 80
#' )
vcol_image <- function(title = NULL,
                       keep_aspect_ratio = TRUE,
                       image_auto_sizing = FALSE,
                       click_to_preview = TRUE,
                       ...) {
  args <- old_names(list2(...))
  col_type_props(
    list(
      cellType = "image",
      keepAspectRatio = keep_aspect_ratio,
      imageAutoSizing = image_auto_sizing,
      clickToPreview = click_to_preview,
      sort = FALSE
    ),
    title = title,
    args
  )
}


#' Checkbox column
#'
#' Display a logical column as checkboxes.
#'
#' @inheritParams vcol_props
#' @param disable Disable checkboxes (values cannot be changed by clicking).
#'
#' @return A named `list` that can be used in [vcolumns()].
#' @export
#'
#' @family columns types
#'
#' @examples
#' data <- data.frame(
#'   task = c("Write code", "Write tests", "Write docs"),
#'   done = c(TRUE, TRUE, FALSE)
#' )
#' vtable(
#'   data,
#'   columns = vcolumns(done = vcol_checkbox(title = "Done", disable = TRUE))
#' )
vcol_checkbox <- function(title = NULL, disable = FALSE, ...) {
  args <- old_names(list2(...))
  col_type_props(
    list(cellType = "checkbox", disable = disable),
    title = title,
    args
  )
}



# Combine properties specific to a cell type with generic ones,
# without passing them through vcol_props() arguments (avoid partial matching,
# e.g. `min` with `min_width`). Properties given in `args` take precedence.
col_type_props <- function(type_props, title, args) {
  modifyList(dropNulls(type_props), do.call(vcol_props, c(list(title = title), args)))
}

# Resolve properties depending on data
finalize_column <- function(col, data) {
  # date-times are sent in UTC (ISO 8601): display them in their own time zone, like R does
  if (inherits(data[[col$field]], "POSIXt") && is.null(col$fieldFormat) && isTRUE((col$cellType %||% "text") == "text"))
    col$fieldFormat <- unclass(format_datetime_default(data[[col$field]]))
  col$icon <- process_icons(col$icon, data = data)
  col$headerIcon <- process_icons(col$headerIcon, data = data, header = TRUE)
  if (identical(col$cellType, "progressbar") && is.null(col$max)) {
    values <- data[[col$field]]
    col$max <- if (is.numeric(values) && any(!is.na(values))) max(values, na.rm = TRUE) else 100
  }
  col
}
