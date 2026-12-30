# Sorting and filtering

``` r

library(vtabler)
library(palmerpenguins)
#> 
#> Attaching package: 'palmerpenguins'
#> The following objects are masked from 'package:datasets':
#> 
#>     penguins, penguins_raw
```

## Sorting

Tables are sortable by default. Disable sorting with:

``` r

vtable(penguins, sort = FALSE)
```

Active sorting on a specific column:

``` r

vtable(
  penguins, 
  sort = FALSE,
  columns = vcolumns(
    bill_length_mm = vcol_props(sort = TRUE)
  )
)
```

Define initial sorting state with:

``` r

vtable(
  penguins, 
  sortState = list(
    list(field = "bill_length_mm", order = "desc")
  )
)
```

## Column filters

With `column_filters = TRUE`, an icon in the header of each column opens
a filter adapted to the type of the column: a slider with minimum and
maximum values for numbers, a list of values with a search box for
factors, logicals and character columns with few distinct values, a text
search for other character columns, and a range of dates for dates.
Filters of several columns are combined, and missing values can be
excluded:

``` r

vtable(penguins, column_filters = TRUE)
```

Choose filters for some columns only with `filter` in
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md)
([`filter_range()`](https://dreamrs.github.io/vtabler/reference/column-filters.md),
[`filter_values()`](https://dreamrs.github.io/vtabler/reference/column-filters.md),
[`filter_text()`](https://dreamrs.github.io/vtabler/reference/column-filters.md),
[`filter_date()`](https://dreamrs.github.io/vtabler/reference/column-filters.md)),
or disable the filter of a column with `filter = FALSE`. Labels can be
translated:

``` r

vtable(
  penguins,
  columns = vcolumns(
    species = vcol_props(filter = filter_values()),
    body_mass_g = vcol_props(filter = filter_range(step = 100)),
    year = vcol_props(filter = filter_values(search = FALSE))
  ),
  filter_labels = list(
    search = "Rechercher...",
    select_all = "Tout s\u00e9lectionner",
    missing = "(Manquant)",
    reset = "R\u00e9initialiser"
  )
)
```

In Shiny, active filters are sent to `input$<outputId>_filters`, they
are combined with filters set with
[`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md),
and
[`vtable_clear_column_filters()`](https://dreamrs.github.io/vtabler/reference/vtable_clear_column_filters.md)
removes them.
