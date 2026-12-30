# Checkbox column

Display a logical column as checkboxes.

## Usage

``` r
vcol_checkbox(title = NULL, disable = FALSE, ...)
```

## Arguments

- title:

  Header name.

- disable:

  Disable checkboxes (values cannot be changed by clicking).

- ...:

  Additional parameters, with their JavaScript names, see [online
  documentation](https://visactor.io/vtable/option/ListTable#columns-text).

## Value

A named `list` that can be used in
[`vcolumns()`](https://dreamrs.github.io/vtabler/reference/vcolumns.md).

## See also

Other columns types:
[`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md),
[`vcol_image()`](https://dreamrs.github.io/vtabler/reference/vcol_image.md),
[`vcol_link()`](https://dreamrs.github.io/vtabler/reference/vcol_link.md),
[`vcol_progressbar()`](https://dreamrs.github.io/vtabler/reference/vcol_progressbar.md),
[`vcol_sparkline()`](https://dreamrs.github.io/vtabler/reference/vcol_sparkline.md)

## Examples

``` r
data <- data.frame(
  task = c("Write code", "Write tests", "Write docs"),
  done = c(TRUE, TRUE, FALSE)
)
vtable(
  data,
  columns = vcolumns(done = vcol_checkbox(title = "Done", disable = TRUE))
)

{"x":{"specs":{"records":{"task":["Write code","Write tests","Write docs"],"done":[true,true,false],".vtabler_rowid":[1,2,3]},"columns":[{"field":"task","title":"task","sort":true},{"field":"done","title":"Done","sort":true,"cellType":"checkbox","disable":true}],"showHeader":true,"transpose":false,"frozenColCount":0,"frozenRowCount":0,"rightFrozenColCount":0,"widthMode":"standard","heightMode":"standard","autoWrapText":false,"autoFillWidth":true,"autoFillHeight":false,"enableTreeStickCell":false},"selectionField":null,"rowidField":".vtabler_rowid","fieldTypes":{"task":"character","done":"logical"},"undo":true,"excelKeyboard":false,"contextMenu":null,"export":null,"columnFilters":false,"filterLabels":null},"evals":[],"jsHooks":[]}
```
