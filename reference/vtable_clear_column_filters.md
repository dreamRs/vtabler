# Clear column filters of a vtable

Remove all filters set with column filters (see
[column-filters](https://dreamrs.github.io/vtabler/reference/column-filters.md)),
from the server. Filters set with
[`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md)
are kept.

## Usage

``` r
vtable_clear_column_filters(proxy)
```

## Arguments

- proxy:

  A proxy created with
  [`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md).

## Value

The `proxy` object, invisibly.

## See also

Other vtable proxy:
[`vtable_add_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md),
[`vtable_export()`](https://dreamrs.github.io/vtabler/reference/vtable_export.md),
[`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md),
[`vtable_select()`](https://dreamrs.github.io/vtabler/reference/vtable_select.md),
[`vtable_sort()`](https://dreamrs.github.io/vtabler/reference/vtable_sort.md),
[`vtable_undo()`](https://dreamrs.github.io/vtabler/reference/vtable_undo.md),
[`vtable_update_cells()`](https://dreamrs.github.io/vtabler/reference/vtable_update_cells.md),
[`vtable_update_data()`](https://dreamrs.github.io/vtabler/reference/vtable_update_data.md),
[`vtable_update_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_update_theme.md)
