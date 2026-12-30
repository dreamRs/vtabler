# Update cells values of a vtable

Change values of some cells in a table, e.g. to restore a value rejected
by a validation made in R. Changes made with this function are not sent
back to `input$<outputId>_edit`.

## Usage

``` r
vtable_update_cells(proxy, rows, field, values)
```

## Arguments

- proxy:

  A proxy created with
  [`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md).

- rows:

  Indices of rows in the original data.

- field:

  Variable(s) to update, recycled to the length of `rows`.

- values:

  New values, recycled to the length of `rows`.

## Value

The `proxy` object, invisibly.

## See also

Other vtable proxy:
[`vtable_add_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md),
[`vtable_clear_column_filters()`](https://dreamrs.github.io/vtabler/reference/vtable_clear_column_filters.md),
[`vtable_export()`](https://dreamrs.github.io/vtabler/reference/vtable_export.md),
[`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md),
[`vtable_select()`](https://dreamrs.github.io/vtabler/reference/vtable_select.md),
[`vtable_sort()`](https://dreamrs.github.io/vtabler/reference/vtable_sort.md),
[`vtable_undo()`](https://dreamrs.github.io/vtabler/reference/vtable_undo.md),
[`vtable_update_data()`](https://dreamrs.github.io/vtabler/reference/vtable_update_data.md),
[`vtable_update_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_update_theme.md)
