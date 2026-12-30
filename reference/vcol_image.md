# Image column

Display images from URLs (or data URIs) in the column.

## Usage

``` r
vcol_image(
  title = NULL,
  keep_aspect_ratio = TRUE,
  image_auto_sizing = FALSE,
  click_to_preview = TRUE,
  ...
)
```

## Arguments

- title:

  Header name.

- keep_aspect_ratio:

  Keep the aspect ratio of images.

- image_auto_sizing:

  Adjust cell size to the size of images.

- click_to_preview:

  Display a larger version of the image when clicked.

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
[`vcol_link()`](https://dreamrs.github.io/vtabler/reference/vcol_link.md),
[`vcol_progressbar()`](https://dreamrs.github.io/vtabler/reference/vcol_progressbar.md),
[`vcol_sparkline()`](https://dreamrs.github.io/vtabler/reference/vcol_sparkline.md)

## Examples

``` r
data <- data.frame(
  name = c("R", "Shiny"),
  logo = c(
    "https://www.r-project.org/logo/Rlogo.png",
    "https://raw.githubusercontent.com/rstudio/shiny/main/man/figures/logo.png"
  )
)
vtable(
  data,
  columns = vcolumns(logo = vcol_image(title = "Logo")),
  default_row_height = 80
)

{"x":{"specs":{"records":{"name":["R","Shiny"],"logo":["https://www.r-project.org/logo/Rlogo.png","https://raw.githubusercontent.com/rstudio/shiny/main/man/figures/logo.png"],".vtabler_rowid":[1,2]},"columns":[{"field":"name","title":"name","sort":true},{"field":"logo","title":"Logo","sort":false,"cellType":"image","keepAspectRatio":true,"imageAutoSizing":false,"clickToPreview":true}],"showHeader":true,"transpose":false,"frozenColCount":0,"frozenRowCount":0,"rightFrozenColCount":0,"widthMode":"standard","heightMode":"standard","autoWrapText":false,"autoFillWidth":true,"autoFillHeight":false,"enableTreeStickCell":false,"defaultRowHeight":80},"selectionField":null,"rowidField":".vtabler_rowid","fieldTypes":{"name":"character","logo":"character"},"undo":false,"excelKeyboard":false,"contextMenu":null,"export":null,"columnFilters":false,"filterLabels":null},"evals":[],"jsHooks":[]}
```
