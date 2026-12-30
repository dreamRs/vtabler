# Icons in cells and headers

Icons to use in the `icon` (cells) and `header_icon` (header) arguments
of
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md)
and other columns types, or in
[`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md).

## Usage

``` r
icon_svg(
  svg,
  color = NULL,
  size = 20,
  tooltip = NULL,
  position = NULL,
  clickable = FALSE,
  name = NULL,
  ...
)

icon_image(
  src,
  shape = c("square", "circle"),
  size = 28,
  tooltip = NULL,
  position = NULL,
  clickable = FALSE,
  name = NULL,
  ...
)

icon_text(
  text,
  color = NULL,
  size = 14,
  tooltip = NULL,
  position = NULL,
  clickable = FALSE,
  name = NULL,
  ...
)
```

## Arguments

- svg:

  SVG code of the icon: a string, or an icon created with e.g.
  `bsicons::bs_icon()` or
  [`fontawesome::fa()`](https://rstudio.github.io/fontawesome/reference/fa.html).

- color:

  Color of the text (by default blue if it is clickable, grey
  otherwise), or color used in place of `currentColor` in SVG code.

- size:

  Size of the icon in pixels, one value or a vector with width and
  height. Font size for texts.

- tooltip:

  Text displayed when the mouse is over the icon.

- position:

  Position in the cell: next to the content (`"contentLeft"`,
  `"contentRight"`), or on a side of the cell (`"left"`, `"right"`).
  Default is `"contentLeft"` in cells, `"contentRight"` in headers and
  `"left"` in
  [`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md).

- clickable:

  Highlight the icon when the mouse is over it, and send clicks to the
  server as `input$<outputId>_icon_click`: a list with `row` (index in
  the original data, `NULL` in headers), `field` (the variable) and
  `name` (name of the icon).

- name:

  Name of the icon, sent when it is clicked. By default, its name in the
  list of icons or `"icon"`.

- ...:

  Other properties of the icon, see [online
  documentation](https://visactor.io/vtable/option/ListTable-columns-text#icon),
  e.g. `visibleTime = "mouseenter_cell"` to display the icon only when
  the mouse is over the cell.

- src:

  Image to display: name of a variable of the data containing URLs (or
  data URIs), to have an image by row, or a single URL. No image is
  displayed for missing values.

- shape:

  Shape of the image, `"circle"` or `"square"`.

- text:

  Text to display.

## Value

An object that can be used in
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md)
and
[`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md).

## Examples

``` r
circle <- '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="10" fill="currentColor"/>
</svg>'

vtable(
  data.frame(name = c("A", "B"), value = 1:2),
  columns = vcolumns(
    name = vcol_props(icon = icon_svg(circle, color = "#5470c6", size = 12)),
    value = vcol_props(header_icon = icon_text("?", tooltip = "Number of items"))
  )
)

{"x":{"specs":{"records":{"name":["A","B"],"value":[1,2],".vtabler_rowid":[1,2]},"columns":[{"field":"name","title":"name","sort":true,"icon":[{"marginLeft":0,"marginRight":8,"type":"svg","svg":"<svg width=\"12\" height=\"12\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\">\n  <circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"#5470c6\"/>\n<\/svg>","width":12,"height":12,"vtabler_clickable":false,"name":"icon","positionType":"contentLeft"}]},{"field":"value","title":"value","sort":true,"headerIcon":[{"cursor":"default","marginLeft":8,"marginRight":0,"type":"text","tooltip":{"title":"Number of items","placement":"bottom"},"content":"?","style":{"fill":"#6C757D","underline":0,"fontSize":14},"vtabler_clickable":false,"name":"icon","positionType":"contentRight"}]}],"showHeader":true,"transpose":false,"frozenColCount":0,"frozenRowCount":0,"rightFrozenColCount":0,"widthMode":"standard","heightMode":"standard","autoWrapText":false,"autoFillWidth":true,"autoFillHeight":false,"enableTreeStickCell":false},"selectionField":null,"rowidField":".vtabler_rowid","fieldTypes":{"name":"character","value":"integer"},"undo":false,"excelKeyboard":false,"contextMenu":null,"export":null,"columnFilters":false,"filterLabels":null},"evals":[],"jsHooks":[]}
# An image by row: src is a variable of the data
users <- data.frame(
  user = c("dreamRs", "rstudio"),
  avatar = c("https://github.com/dreamRs.png", "https://github.com/rstudio.png")
)
vtable(
  users,
  columns = vcolumns(
    user = vcol_props(icon = icon_image("avatar", shape = "circle"), width = 200),
    .include_all_columns = FALSE
  )
)

{"x":{"specs":{"records":{"user":["dreamRs","rstudio"],"avatar":["https://github.com/dreamRs.png","https://github.com/rstudio.png"],".vtabler_rowid":[1,2]},"columns":[{"field":"user","title":"user","sort":true,"width":200,"icon":[{"marginLeft":0,"marginRight":8,"type":"image","shape":"circle","width":28,"height":28,"vtabler_clickable":false,"name":"icon","positionType":"contentLeft","vtabler_src":"avatar"}]}],"showHeader":true,"transpose":false,"frozenColCount":0,"frozenRowCount":0,"rightFrozenColCount":0,"widthMode":"standard","heightMode":"standard","autoWrapText":false,"autoFillWidth":true,"autoFillHeight":false,"enableTreeStickCell":false},"selectionField":null,"rowidField":".vtabler_rowid","fieldTypes":{"user":"character","avatar":"character"},"undo":false,"excelKeyboard":false,"contextMenu":null,"export":null,"columnFilters":false,"filterLabels":null},"evals":[],"jsHooks":[]}
```
