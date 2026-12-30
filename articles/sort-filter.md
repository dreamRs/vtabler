# Sorting, filtering, grouping and selecting rows

``` r

library(vtabler)
library(palmerpenguins)
#> 
#> Attaching package: 'palmerpenguins'
#> The following objects are masked from 'package:datasets':
#> 
#>     penguins, penguins_raw
```

Examples use a few variables of the `penguins` data:

``` r

peng <- data.frame(
  species = penguins$species,
  island = penguins$island,
  bill_length = penguins$bill_length_mm,
  mass = penguins$body_mass_g,
  sex = penguins$sex
)
```

## Sorting

Tables are sortable by default: click the icon in a header to sort by
this column, in ascending then descending order. Disable sorting for the
whole table with `sort = FALSE`, or choose the columns that can be
sorted:

``` r

vtable(
  peng,
  sort = FALSE,
  columns = vcolumns(
    bill_length = vcol_props(sort = TRUE),
    mass = vcol_props(sort = TRUE)
  )
)
```

`sort_state` defines the initial order, with one or several variables:

``` r

vtable(
  peng,
  sort_state = list(
    list(field = "species", order = "desc"),
    list(field = "mass", order = "desc")
  )
)
```

Texts are sorted in alphabetical order. For another order, `sort`
accepts a JavaScript function comparing two values (`order` is `"asc"`
or `"desc"`):

``` r

tasks <- data.frame(
  task = c("Import data", "Write report", "Fix a typo", "Send results"),
  priority = c("medium", "high", "low", "high")
)
vtable(
  tasks,
  columns = vcolumns(
    priority = vcol_props(
      sort = JS(
        "(a, b, order) => {
          const levels = ['low', 'medium', 'high'];
          const diff = levels.indexOf(a) - levels.indexOf(b);
          return order === 'desc' ? -diff : diff;
        }"
      )
    )
  ),
  sort_state = list(field = "priority", order = "desc"),
  height = 210
)
```

## Column filters

With `column_filters = TRUE`, an icon in the header of each column opens
a filter adapted to its type:

| Type of the column | Filter | Function |
|----|----|----|
| Numbers | slider with minimum and maximum values | [`filter_range()`](https://dreamrs.github.io/vtabler/reference/column-filters.md) |
| Factors, logicals, texts with few distinct values | list of values with a search box | [`filter_values()`](https://dreamrs.github.io/vtabler/reference/column-filters.md) |
| Other texts | text to search | [`filter_text()`](https://dreamrs.github.io/vtabler/reference/column-filters.md) |
| Dates and date-times | range of dates | [`filter_date()`](https://dreamrs.github.io/vtabler/reference/column-filters.md) |

Filters of several columns are combined, and missing values can be
excluded:

``` r

vtable(peng, column_filters = TRUE)
```

Use `filter` in
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md)
to have filters on some columns only, or to change the default one. With
`column_filters = TRUE`, `filter = FALSE` removes the filter of a
column:

``` r

vtable(
  peng,
  columns = vcolumns(
    species = vcol_props(filter = filter_values(search = FALSE)),
    island = vcol_props(filter = filter_text()),
    mass = vcol_props(filter = filter_range(step = 100))
  )
)
```

Labels can be translated with `filter_labels`:

``` r

vtable(
  peng,
  column_filters = TRUE,
  filter_labels = list(
    search = "Rechercher...",
    select_all = "Tout s\u00e9lectionner",
    missing = "(Manquant)",
    reset = "R\u00e9initialiser"
  )
)
```

## Grouping rows

`group_by` groups rows by one or several variables. Groups can be
collapsed with the arrow of their title:

``` r

vtable(peng, group_by = "species")
```

With `enable_tree_stick_cell = TRUE`, the title of the current group
stays visible when scrolling:

``` r

vtable(peng, group_by = c("species", "island"), enable_tree_stick_cell = TRUE)
```

## Selecting rows

`selection` adds a column of checkboxes to select several rows, or radio
buttons (`"radio"`) to select a single one:

``` r

vtable(peng, selection = "checkbox")
```

## Freezing columns

Keep the first columns visible when scrolling horizontally with
`frozen_col_count`, and the last ones with `right_frozen_col_count`:

``` r

vtable(
  penguins,
  frozen_col_count = 1,
  columns = vcolumns(.default_col_props = vcol_props(width = 180))
)
```

## In Shiny

The current state of the table is available in `input$<outputId>_sort`,
`input$<outputId>_filters` and `input$<outputId>_selection`, where rows
are indices in the original data, even if the table is sorted or
filtered. From the server, use
[`vtable_sort()`](https://dreamrs.github.io/vtabler/reference/vtable_sort.md),
[`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md),
[`vtable_clear_column_filters()`](https://dreamrs.github.io/vtabler/reference/vtable_clear_column_filters.md),
[`vtable_select()`](https://dreamrs.github.io/vtabler/reference/vtable_select.md)
and
[`vtable_clear_selection()`](https://dreamrs.github.io/vtabler/reference/vtable_select.md),
see the article [Using vtabler in
Shiny](https://dreamrs.github.io/vtabler/articles/shiny.html).
