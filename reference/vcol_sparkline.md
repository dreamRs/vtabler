# Sparkline column

Display a small line chart in each cell. Data must be a list-column of
numeric vectors.

## Usage

``` r
vcol_sparkline(
  title = NULL,
  color = NULL,
  line_width = 2,
  smooth = FALSE,
  points = c("none", "all", "isolatedPoint"),
  domain = NULL,
  spec = list(),
  ...
)
```

## Arguments

- title:

  Header name.

- color:

  Color of the line.

- line_width:

  Width of the line.

- smooth:

  Draw a smooth line.

- points:

  Points to display: `"none"`, `"all"` or `"isolatedPoint"` (points
  without neighbours, e.g. surrounded by `NA`).

- domain:

  Range of the y-axis, a numeric vector of length 2. If `NULL`
  (default), each sparkline uses its own range; use
  `range(unlist(data$var), na.rm = TRUE)` to share the same scale across
  rows.

- spec:

  Other properties of the sparkline, see [online
  documentation](https://visactor.io/vtable/option/ListTable-columns-sparkline#sparklineSpec).

- ...:

  Additional parameters, with their JavaScript names, see [online
  documentation](https://visactor.io/vtable/option/ListTable#columns-text).

## Value

A named `list` that can be used in
[`vcolumns()`](https://dreamrs.github.io/vtabler/reference/vcolumns.md).

## See also

Other columns types:
[`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md),
[`vcol_checkbox()`](https://dreamrs.github.io/vtabler/reference/vcol_checkbox.md),
[`vcol_image()`](https://dreamrs.github.io/vtabler/reference/vcol_image.md),
[`vcol_link()`](https://dreamrs.github.io/vtabler/reference/vcol_link.md),
[`vcol_progressbar()`](https://dreamrs.github.io/vtabler/reference/vcol_progressbar.md)

## Examples

``` r
data <- data.frame(
  name = c("A", "B", "C"),
  trend = I(list(c(1, 3, 2, 5, 4), c(5, 4, 3, 2, 1), c(2, 2, 3, 3, 4)))
)
vtable(
  data,
  columns = vcolumns(
    trend = vcol_sparkline(title = "Trend", color = "#91cc75", width = 150)
  )
)

{"x":{"specs":{"records":{"name":["A","B","C"],"trend":[[1,3,2,5,4],[5,4,3,2,1],[2,2,3,3,4]],".vtabler_rowid":[1,2,3]},"columns":[{"field":"name","title":"name","sort":true},{"field":"trend","title":"Trend","sort":false,"cellType":"sparkline","sparklineSpec":{"type":"line","xField":"x","yField":"y","smooth":false,"pointShowRule":"none","line":{"style":{"stroke":"#91cc75","strokeWidth":2}},"point":{"style":{"stroke":"#91cc75","fill":"#91cc75"}}},"width":150}],"showHeader":true,"transpose":false,"frozenColCount":0,"frozenRowCount":0,"rightFrozenColCount":0,"widthMode":"standard","heightMode":"standard","autoWrapText":false,"autoFillWidth":true,"autoFillHeight":false,"enableTreeStickCell":false},"selectionField":null,"rowidField":".vtabler_rowid","fieldTypes":{"name":"character","trend":"other"},"undo":false,"excelKeyboard":false,"contextMenu":null,"export":null,"columnFilters":false,"filterLabels":null},"evals":[],"jsHooks":[]}
```
