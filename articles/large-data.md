# Large data

``` r

library(vtabler)
```

VTable only draws the cells that are visible, so tables with hundreds of
thousands of rows stay fluid: on a modest machine, a table of 1 million
rows and 8 columns is displayed in less than a second and scrolls at 60
frames per second. All data is still sent to the browser (about 73 MB of
JSON for this table, also embedded in a saved HTML page), so for very
large data prefer filtering or aggregating in R before.

A few tips to keep large tables responsive:

- **Sorting**: VTable sorts about 8 times slower than a native
  JavaScript sort (about 5 seconds for 1 million random numbers). Beyond
  a few hundred thousand rows, you can disable sorting in the table and
  sort data in R, then send it with
  [`vtable_update_data()`](https://dreamrs.github.io/vtabler/reference/vtable_update_data.md):

``` r

output$table <- renderVtable({
  vtable(isolate(rv$data), sort = FALSE)
})
observeEvent(input$sort_by, {
  rv$data <- rv$data[order(rv$data[[input$sort_by]]), , drop = FALSE]
  vtable_update_data(vtableProxy("table"), rv$data)
})
```

- **Updating values**:
  [`vtable_update_data()`](https://dreamrs.github.io/vtabler/reference/vtable_update_data.md)
  sends all data again (about 50 MB for 1 million rows and 4 columns),
  use
  [`vtable_update_cells()`](https://dreamrs.github.io/vtabler/reference/vtable_update_cells.md)
  to change a few values, and
  [`vtable_add_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md)
  /
  [`vtable_delete_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md)
  to add or remove rows.

- **Edits**: apply edits to your data with
  [`vtable_edit_data()`](https://dreamrs.github.io/vtabler/reference/vtable_edit_data.md),
  it updates each variable once, even when many cells are pasted at
  once.

- **Re-rendering**: when
  [`renderVtable()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
  is invalidated, the existing table is updated, but columns, sort,
  filters and scroll position are reset; use a proxy to change data
  only.

- **Wide tables**: VTable keeps cells for up to 100 columns and 200 rows
  in memory, whatever the size of the screen, which slows down vertical
  scrolling of tables with many columns. Options `maintainedColumnCount`
  and `maintainedDataCount` (passed through `...`) reduce these numbers:
  with 100 columns, vertical scrolling goes from about 30 to 47 frames
  per second and the table is displayed twice as fast. Keep them above
  the number of columns and rows visible at once (about twice is a good
  value):

``` r

vtable(wide_data, maintainedColumnCount = 32, maintainedDataCount = 60)
```
