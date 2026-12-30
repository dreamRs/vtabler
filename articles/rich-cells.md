# Rich cells: bars, sparklines, images and icons

``` r

library(vtabler)
```

Besides text, columns can display progress bars, sparklines, links,
images or checkboxes, with functions used in place of
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md).
They accept the same arguments (`title`, `width`, `format`, …).

## Progress bars

[`vcol_progressbar()`](https://dreamrs.github.io/vtabler/reference/vcol_progressbar.md)
displays a bar below values, between `min` and `max` (by default 0 and
the maximum of the column). Change its height to fill the cell, and
choose its colors:

``` r

states <- data.frame(
  state = state.name,
  population = state.x77[, "Population"] * 1000,
  illiteracy = state.x77[, "Illiteracy"] / 100
)

vtable(
  states,
  columns = vcolumns(
    population = vcol_progressbar(format = format_number(locale = "en-US"), bar_color = "#5470C6"),
    illiteracy = vcol_progressbar(
      max = 0.03,
      format = format_percent(digits = 1, locale = "en-US"),
      bar_color = "#FFD8A8",
      bar_bg_color = "#FFF4E6",
      bar_height = "100%"
    )
  )
)
```

With `bar_type = "negative"`, bars start from an axis at zero, with a
color for positive values and another for negative ones:

``` r

balance <- data.frame(
  account = c("Sales", "Marketing", "R&D", "Support", "Training"),
  variation = c(12.5, -4.2, 31, -18, 6.3)
)
vtable(
  balance,
  columns = vcolumns(
    variation = vcol_progressbar(
      min = -40, max = 40,
      bar_type = "negative",
      bar_height = "60%",
      style = list(barPositiveColor = "#8CE99A", barNegativeColor = "#FFA8A8")
    )
  ),
  height = 250
)
```

## Sparklines

[`vcol_sparkline()`](https://dreamrs.github.io/vtabler/reference/vcol_sparkline.md)
draws a small line chart in each cell. Data must be a list-column of
numeric vectors, created here from the number of airline passengers by
month (dataset `AirPassengers`):

``` r

months <- unname(split(as.numeric(AirPassengers), rep(1949:1960, each = 12)))
passengers <- data.frame(year = 1949:1960, total = sapply(months, sum))
passengers$months <- I(months)

vtable(
  passengers,
  columns = vcolumns(
    months = vcol_sparkline(title = "January to December", color = "#5470C6", width = 300)
  )
)
```

By default, each line has its own scale. Use `domain` to share the same
one and compare rows:

``` r

vtable(
  passengers,
  columns = vcolumns(
    months = vcol_sparkline(
      title = "January to December",
      color = "#EE6666",
      smooth = TRUE,
      points = "all",
      domain = range(AirPassengers),
      width = 300
    )
  ),
  height = 530
)
```

## Links

[`vcol_link()`](https://dreamrs.github.io/vtabler/reference/vcol_link.md)
uses values as URLs, or builds them with a template, where names of
variables are written between braces:

``` r

vtable(
  states[c("state", "population")],
  columns = vcolumns(
    state = vcol_link(template = "https://en.wikipedia.org/wiki/{state}")
  )
)
```

## Images

[`vcol_image()`](https://dreamrs.github.io/vtabler/reference/vcol_image.md)
displays images from URLs or data URIs. Click an image to enlarge it.
Increase the height of rows with `default_row_height`:

``` r

flag <- function(...) {
  colors <- c(...)
  svg <- paste0(
    '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60">',
    paste0('<rect x="', c(0, 30, 60), '" width="30" height="60" fill="', colors, '"/>', collapse = ""),
    '</svg>'
  )
  paste0("data:image/svg+xml;utf8,", utils::URLencode(svg, reserved = TRUE))
}

countries <- data.frame(
  country = c("France", "Italy", "Ireland", "Belgium"),
  flag = c(
    flag("#000091", "#FFFFFF", "#E1000F"),
    flag("#008C45", "#F4F5F0", "#CD212A"),
    flag("#169B62", "#FFFFFF", "#FF883E"),
    flag("#000000", "#FDDA24", "#EF3340")
  )
)
vtable(
  countries,
  columns = vcolumns(flag = vcol_image(title = "Flag")),
  default_row_height = 60,
  height = 305
)
```

## Checkboxes

[`vcol_checkbox()`](https://dreamrs.github.io/vtabler/reference/vcol_checkbox.md)
displays logical values as checkboxes. Use `disable = TRUE` to prevent
changes:

``` r

vtable(
  data.frame(
    task = c("Write code", "Write tests", "Write docs"),
    done = c(TRUE, TRUE, FALSE)
  ),
  columns = vcolumns(done = vcol_checkbox(title = "Done")),
  height = 170
)
```

## Icons

Icons are displayed next to the content of cells or headers, with the
arguments `icon` and `header_icon` of all columns functions. Three
functions create them:

- [`icon_svg()`](https://dreamrs.github.io/vtabler/reference/icons.md):
  SVG code, or an icon from {bsicons} or {fontawesome},
- [`icon_image()`](https://dreamrs.github.io/vtabler/reference/icons.md):
  an image, from a URL or from a variable containing URLs to have an
  image by row,
- [`icon_text()`](https://dreamrs.github.io/vtabler/reference/icons.md):
  a text.

``` r

avatar <- function(letter, color) {
  svg <- sprintf(
    paste0(
      '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28">',
      '<rect width="28" height="28" fill="%s"/>',
      '<text x="14" y="19" font-size="14" font-family="Arial" text-anchor="middle" fill="white">%s</text>',
      '</svg>'
    ),
    color, letter
  )
  paste0("data:image/svg+xml;utf8,", utils::URLencode(svg, reserved = TRUE))
}
mail <- '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
  <rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>
</svg>'

team <- data.frame(
  name = c("Ann", "Bob", "Carl"),
  email = c("ann@example.com", "bob@example.com", "carl@example.com"),
  score = c(82, 67, 91),
  photo = avatar(c("A", "B", "C"), c("#5470C6", "#91CC75", "#EE6666"))
)

vtable(
  team,
  columns = vcolumns(
    photo = vcol_props(hide = TRUE),
    name = vcol_props(icon = icon_image("photo", shape = "circle")),
    email = vcol_props(icon = icon_svg(mail, color = "#868E96", size = 16)),
    score = vcol_props(header_icon = icon_text("?", tooltip = "Out of 100"))
  ),
  height = 170
)
```

## Actions

[`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md)
creates a column of clickable icons, which does not have to be in the
data. It is not sorted, edited, filtered nor exported:

``` r

trash <- '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>
</svg>'

vtable(
  team[c("name", "score")],
  columns = vcolumns(
    actions = vcol_actions(
      title = "Actions",
      edit = icon_text("Edit"),
      delete = icon_svg(trash, color = "#E03131", tooltip = "Delete")
    )
  ),
  height = 170
)
```

In Shiny, clicks are available in `input$<outputId>_icon_click`, with
the row in the original data (even if the table is sorted or filtered),
the variable and the name of the icon:

``` r

observeEvent(input$table_icon_click, {
  click <- input$table_icon_click
  if (click$name == "delete") {
    rv$data <- rv$data[-click$row, , drop = FALSE]
    vtable_delete_rows(vtableProxy("table"), click$row)
  }
})
```

Other icons send their clicks with `clickable = TRUE`.
