# Filter a vtable

Display only rows matching some values, or a JavaScript predicate.
Calling `vtable_filter()` replaces previous filters, call it without
filters to display all rows. Selection is reset when filters are
updated. These filters are combined with column filters set by users
(see
[column-filters](https://dreamrs.github.io/vtabler/reference/column-filters.md)).

## Usage

``` r
vtable_filter(proxy, ..., filter_func = NULL)
```

## Arguments

- proxy:

  A proxy created with
  [`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md).

- ...:

  Named arguments, where names are variables and values are the values
  to keep, e.g. `species = c("Adelie", "Gentoo")`.

- filter_func:

  A JavaScript function as a character string, taking a record (row) as
  argument and returning `true` to keep it, e.g.
  `"row => row.bill_length_mm > 50"`.

## Value

The `proxy` object, invisibly.

## See also

Other vtable proxy:
[`vtable_add_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md),
[`vtable_clear_column_filters()`](https://dreamrs.github.io/vtabler/reference/vtable_clear_column_filters.md),
[`vtable_export()`](https://dreamrs.github.io/vtabler/reference/vtable_export.md),
[`vtable_select()`](https://dreamrs.github.io/vtabler/reference/vtable_select.md),
[`vtable_sort()`](https://dreamrs.github.io/vtabler/reference/vtable_sort.md),
[`vtable_undo()`](https://dreamrs.github.io/vtabler/reference/vtable_undo.md),
[`vtable_update_cells()`](https://dreamrs.github.io/vtabler/reference/vtable_update_cells.md),
[`vtable_update_data()`](https://dreamrs.github.io/vtabler/reference/vtable_update_data.md),
[`vtable_update_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_update_theme.md)
