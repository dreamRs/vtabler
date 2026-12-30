# Export data from a vtable

Download rows displayed in a table (sorted and filtered) as a CSV or an
Excel file, from the browser. Also available in
[`vtable_context_menu()`](https://dreamrs.github.io/vtabler/reference/vtable_context_menu.md).

## Usage

``` r
vtable_export(
  proxy,
  format = c("csv", "xlsx"),
  filename = "table",
  formatted = FALSE,
  sep = ",",
  escape_formulas = FALSE
)
```

## Arguments

- proxy:

  A proxy created with
  [`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md).

- format:

  `"csv"` or `"xlsx"`. Excel export requires
  `vtable(export_excel = TRUE)`.

- filename:

  Name of the file, without extension.

- formatted:

  Export values as formatted in the table instead of values from data.

- sep:

  Field separator for CSV files.

- escape_formulas:

  In CSV files, add a quote before texts starting with `=`, `+`, `-` or
  `@` (except numbers), so that spreadsheets do not run them as
  formulas. Recommended if data come from people you do not trust.
  Values are changed in the file, so default is `FALSE`.

## Value

The `proxy` object, invisibly.

## See also

Other vtable proxy:
[`vtable_add_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md),
[`vtable_clear_column_filters()`](https://dreamrs.github.io/vtabler/reference/vtable_clear_column_filters.md),
[`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md),
[`vtable_select()`](https://dreamrs.github.io/vtabler/reference/vtable_select.md),
[`vtable_sort()`](https://dreamrs.github.io/vtabler/reference/vtable_sort.md),
[`vtable_undo()`](https://dreamrs.github.io/vtabler/reference/vtable_undo.md),
[`vtable_update_cells()`](https://dreamrs.github.io/vtabler/reference/vtable_update_cells.md),
[`vtable_update_data()`](https://dreamrs.github.io/vtabler/reference/vtable_update_data.md),
[`vtable_update_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_update_theme.md)
