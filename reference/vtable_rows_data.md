# Apply rows added or deleted in a vtable

Update a `data.frame` with rows inserted or deleted from the context
menu of a table (`input$<outputId>_rows`, see
[`vtable_context_menu()`](https://dreamrs.github.io/vtabler/reference/vtable_context_menu.md)):
new rows are filled with `NA`.

## Usage

``` r
vtable_rows_data(data, rows)
```

## Arguments

- data:

  The `data.frame` displayed in the table.

- rows:

  Value of `input$<outputId>_rows`: a list with `action` (`"add"` or
  `"delete"`), and `position` and `n` (for `"add"`) or `rows` (for
  `"delete"`).

## Value

`data` with rows added or deleted.

## Examples

``` r
data <- data.frame(x = 1:3, y = c("a", "b", "c"))
vtable_rows_data(data, list(action = "add", position = 2, n = 1))
#>    x    y
#> 1  1    a
#> 2 NA <NA>
#> 3  2    b
#> 4  3    c
vtable_rows_data(data, list(action = "delete", rows = c(1, 3)))
#>   x y
#> 1 2 b
```
