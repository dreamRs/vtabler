# Rich cells: bars, sparklines, links and icons

``` r

library(vtabler)
library(palmerpenguins)
#> 
#> Attaching package: 'palmerpenguins'
#> The following objects are masked from 'package:datasets':
#> 
#>     penguins, penguins_raw
```

## Cell types

Besides text, columns can display progress bars, sparklines, links,
images or checkboxes:

``` r

vtable(
  penguins,
  columns = vcolumns(
    body_mass_g = vcol_progressbar(title = "Body mass", barColor = "#5470c6")
  )
)
```

Sparklines need a list-column of numeric vectors:

``` r

set.seed(42)
trends <- data.frame(
  product = c("A", "B", "C", "D"),
  sales = I(lapply(1:4, function(i) cumsum(rnorm(12))))
)
vtable(
  trends,
  columns = vcolumns(
    sales = vcol_sparkline(title = "Monthly sales", color = "#91cc75", points = "all")
  ),
  height = 210
)
```

``` r

vtable(
  penguins,
  columns = vcolumns(
    species = vcol_link(template = "https://en.wikipedia.org/wiki/{species}_penguin")
  )
)
```

## Icons

Icons can be added next to the content of cells or headers, with the
arguments `icon` and `headerIcon` of
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md)
and other columns types. An icon is an SVG
([`icon_svg()`](https://dreamrs.github.io/vtabler/reference/icons.md)),
an image
([`icon_image()`](https://dreamrs.github.io/vtabler/reference/icons.md))
or a text
([`icon_text()`](https://dreamrs.github.io/vtabler/reference/icons.md)).
[`icon_image()`](https://dreamrs.github.io/vtabler/reference/icons.md)
accepts the name of a variable containing URLs, to have an image by row,
and [`icon_svg()`](https://dreamrs.github.io/vtabler/reference/icons.md)
accepts icons from {bsicons} or {fontawesome}.

[`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md)
creates a column of clickable icons, which does not have to be in the
data:

``` r

avatar <- function(letter, color) {
  svg <- sprintf(
    '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><rect width="28" height="28" fill="%s"/><text x="14" y="19" font-size="14" font-family="Arial" text-anchor="middle" fill="white">%s</text></svg>',
    color, letter
  )
  paste0("data:image/svg+xml;utf8,", utils::URLencode(svg, reserved = TRUE))
}
trash <- '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>
</svg>'

team <- data.frame(
  name = c("Ann", "Bob", "Carl"),
  score = c(82, 67, 91),
  photo = avatar(c("A", "B", "C"), c("#5470c6", "#91cc75", "#ee6666"))
)

vtable(
  team,
  columns = vcolumns(
    name = vcol_props(title = "Name", icon = icon_image("photo", shape = "circle"), width = 160),
    score = vcol_props(title = "Score", headerIcon = icon_text("?", tooltip = "Out of 100"), width = 140),
    actions = vcol_actions(
      title = "Actions",
      edit = icon_text("Edit"),
      delete = icon_svg(trash, color = "#e03131", tooltip = "Delete")
    ),
    .include_all_columns = FALSE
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
    vtable_delete_rows(vtableProxy("table"), click$row)
  }
})
```

Other icons are clickable with `clickable = TRUE`.
