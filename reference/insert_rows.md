# Insert rows in a data.frame

Helper to make in R the same change as
[`vtable_add_rows()`](https://dreamrs.github.io/vtabler/reference/vtable_add_rows.md).

## Usage

``` r
insert_rows(data, rows, position = NULL)
```

## Arguments

- data:

  A `data.frame`.

- rows:

  A `data.frame` with rows to add.

- position:

  Index of the first new row. If `NULL` (default), rows are added at the
  end.

## Value

`data` with new rows.

## Examples

``` r
insert_rows(data.frame(x = 1:3), data.frame(x = 10), position = 2)
#>    x
#> 1  1
#> 2 10
#> 3  2
#> 4  3
```
