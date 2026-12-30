# Select rows in a vtable

Set selected rows of a table created with `selection = "checkbox"` or
`selection = "radio"`, or clear current selection. Selection is sent
back to `input$<outputId>_selection`.

## Usage

``` r
vtable_select(proxy, rows)

vtable_clear_selection(proxy)
```

## Arguments

- proxy:

  A proxy created with
  [`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md).

- rows:

  Indices of rows to select in the original data. Previous selection is
  replaced. With `selection = "radio"`, only the first index is used.

## Value

The `proxy` object, invisibly.

## See also

Other vtable proxy:
[`vtable_add_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md),
[`vtable_clear_column_filters()`](https://dreamrs.github.io/vtabler/reference/vtable_clear_column_filters.md),
[`vtable_export()`](https://dreamrs.github.io/vtabler/reference/vtable_export.md),
[`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md),
[`vtable_sort()`](https://dreamrs.github.io/vtabler/reference/vtable_sort.md),
[`vtable_undo()`](https://dreamrs.github.io/vtabler/reference/vtable_undo.md),
[`vtable_update_cells()`](https://dreamrs.github.io/vtabler/reference/vtable_update_cells.md),
[`vtable_update_data()`](https://dreamrs.github.io/vtabler/reference/vtable_update_data.md),
[`vtable_update_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_update_theme.md)
