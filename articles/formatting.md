# Formatting values, cells and rows

``` r

library(vtabler)
library(palmerpenguins)
#> 
#> Attaching package: 'palmerpenguins'
#> The following objects are masked from 'package:datasets':
#> 
#>     penguins, penguins_raw
```

Three tools change the appearance of a table:

- `format`, to choose how values are written (decimals, currency, date,
  …),
- `style`, to change colors, fonts and alignment of the cells of a
  column, with fixed or conditional values,
- themes, to change the whole table, see
  [`vtable_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_theme.md).

Most examples use a few rows and variables of the `penguins` data:

``` r

peng <- data.frame(
  species = penguins$species,
  bill_length = penguins$bill_length_mm,
  flipper = penguins$flipper_length_mm,
  mass = penguins$body_mass_g,
  sex = penguins$sex
)[c(1:4, 153:156, 277:280), ]
```

## Formatting values

Numbers and dates can be formatted with
[`format_number()`](https://dreamrs.github.io/vtabler/reference/format-values.md),
[`format_percent()`](https://dreamrs.github.io/vtabler/reference/format-values.md),
[`format_currency()`](https://dreamrs.github.io/vtabler/reference/format-values.md)
and
[`format_date()`](https://dreamrs.github.io/vtabler/reference/format-values.md),
used in the `format` argument of
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md).
Only the display changes, sorting still uses the original values:

``` r

vtable(
  peng,
  columns = vcolumns(
    bill_length = vcol_props(format = format_number(digits = 2)),
    mass = vcol_props(format = format_number(locale = "fr-FR", suffix = " g"))
  )
)
```

``` r

sales <- data.frame(
  date = as.Date("2024-01-01") + c(0, 31, 60),
  share = c(0.152, 0.5, 0.987),
  price = c(9.99, 1500, 23)
)
vtable(
  sales,
  columns = vcolumns(
    date = vcol_props(format = format_date(date_style = "long", locale = "en-GB")),
    share = vcol_props(format = format_percent(digits = 1)),
    price = vcol_props(format = format_currency("EUR", locale = "fr-FR"))
  ),
  height = 170
)
```

Other options of
[Intl.NumberFormat](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat)
and
[Intl.DateTimeFormat](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat)
can be used with `options`, for instance to write large numbers in a
compact way or to display a month and a year. `na` is the text displayed
for missing values:

``` r

countries <- data.frame(
  country = c("France", "Japan", "Brazil"),
  population = c(68287487, 123802000, 212583750),
  change = c(0.0025, -0.0044, NA),
  updated = as.Date(c("2024-01-01", "2024-10-01", "2024-07-01"))
)
vtable(
  countries,
  columns = vcolumns(
    population = vcol_props(
      format = format_number(digits = 1, locale = "en-US", options = list(notation = "compact"))
    ),
    change = vcol_props(
      format = format_percent(digits = 2, na = "unknown", options = list(signDisplay = "always"))
    ),
    updated = vcol_props(
      format = format_date(locale = "en-GB", options = list(month = "long", year = "numeric"))
    )
  ),
  height = 170
)
```

## Style of a column

`style` applies to the cells of a column and `header_style` to its
header. Use `.default_col_props` for properties common to all columns:

``` r

vtable(
  peng,
  columns = vcolumns(
    species = vcol_props(
      style = list(fontWeight = "bold", color = "#1864AB")
    ),
    mass = vcol_props(
      style = list(textAlign = "right", bgColor = "#F1F3F5"),
      header_style = list(textAlign = "right", bgColor = "#DEE2E6")
    ),
    .default_col_props = vcol_props(style = list(fontSize = 13))
  )
)
```

## Conditional formatting

Style properties of columns (`bgColor`, `color`, `fontWeight`,
`fontStyle`, `lineThrough`, `borderColor`, …) can be JavaScript
functions, evaluated for each cell. They receive an object with:

- `dataValue`: the value in data, and `value`: the value displayed
  (after formatting),
- `row` and `col`: position of the cell,
- `table`: the table, e.g. to get the whole row with
  `args.table.getCellOriginRecord(args.col, args.row)`.

A function must return a value for every cell: for instance, a text
color returning `undefined` makes the text invisible, so return a
default color when the condition is not met. Also check missing values
(`null`) explicitly: in JavaScript, `null < 190` is `true`.

### Cells according to their value

``` r

vtable(
  peng,
  columns = vcolumns(
    bill_length = vcol_props(
      style = list(
        color = JS("args => args.dataValue > 45 ? '#C0392B' : '#000'"),
        fontWeight = JS("args => args.dataValue > 45 ? 'bold' : 'normal'")
      )
    ),
    flipper = vcol_props(
      style = list(
        bgColor = JS(
          "args => args.dataValue !== null && args.dataValue < 190 ? '#FFF3BF' : '#FFF'"
        )
      )
    )
  )
)
```

Several thresholds, and missing values:

``` r

vtable(
  peng,
  columns = vcolumns(
    mass = vcol_props(
      style = list(
        bgColor = JS(
          "args => {
            const v = args.dataValue;
            if (v === null || v === undefined) return '#EEEEEE';
            if (v < 3500) return '#D3F9D8';
            if (v < 4500) return '#FFF3BF';
            return '#FFC9C9';
          }"
        )
      )
    )
  )
)
```

### Color scale

To use any palette from R, compute a color for each row in a new
variable, hide it with `hide = TRUE`, and use it in the style function.
The color of the text can be chosen in the same way, to stay readable on
dark backgrounds:

``` r

pal <- colorRampPalette(c("#FFF5EB", "#FD8D3C", "#7F2704"))(100)
peng_colors <- peng
peng_colors$mass_color <- pal[cut(peng$mass, breaks = 100, labels = FALSE)]

vtable(
  peng_colors,
  columns = vcolumns(
    mass_color = vcol_props(hide = TRUE),
    mass = vcol_props(
      style = list(
        bgColor = JS(
          "args => {
            const row = args.table.getCellOriginRecord(args.col, args.row);
            return row && row.mass_color ? row.mass_color : '#FFF';
          }"
        ),
        color = JS(
          "args => args.dataValue > 5000 ? '#FFF' : '#000'"
        )
      )
    )
  )
)
```

With several columns, a function writing the properties of a column
avoids repeating the code. Here with a diverging palette from {scales},
centered on zero:

``` r

set.seed(123)
returns <- data.frame(
  fund = paste("Fund", LETTERS[1:8]),
  round(matrix(rnorm(32, sd = 0.04), ncol = 4, dimnames = list(NULL, paste0("Q", 1:4))), 3)
)
quarters <- paste0("Q", 1:4)

pal <- scales::col_numeric(c("#C92A2A", "#FFFFFF", "#2B8A3E"), domain = c(-0.1, 0.1))
colors <- as.data.frame(lapply(returns[quarters], pal))
names(colors) <- paste0(quarters, "_color")

col_scale <- function(variable) {
  vcol_props(
    format = format_percent(digits = 1, locale = "en-US"),
    style = list(
      textAlign = "center",
      bgColor = JS(sprintf(
        "args => {
          const row = args.table.getCellOriginRecord(args.col, args.row);
          return row ? row['%s_color'] : '#FFF';
        }",
        variable
      ))
    )
  )
}

cols <- c(
  sapply(quarters, col_scale, simplify = FALSE),
  sapply(names(colors), function(x) vcol_props(hide = TRUE), simplify = FALSE)
)

vtable(
  cbind(returns, colors),
  columns = vcolumns(!!!cols),
  height = 370
)
```

### Whole rows

To format entire rows according to one variable, set the style for all
columns with `.default_col_props`, and get the row with
`getCellOriginRecord()`:

``` r

vtable(
  peng,
  columns = vcolumns(
    .default_col_props = vcol_props(
      style = list(
        bgColor = JS(
          "args => {
            const row = args.table.getCellOriginRecord(args.col, args.row);
            if (row && row.species === 'Gentoo') return '#E7F5FF';
            if (row && row.species === 'Chinstrap') return '#FFF4E6';
            return '#FFF';
          }"
        ),
        fontStyle = JS(
          "args => {
            const row = args.table.getCellOriginRecord(args.col, args.row);
            return row && row.sex === null ? 'italic' : 'normal';
          }"
        )
      )
    )
  )
)
```

The same function can also be set in the body style of a theme, which
then applies to every cell of the body, including the selection column:

``` r

vtable(
  peng,
  selection = "checkbox",
  theme = vtable_theme(
    bodyStyle = list(
      bgColor = JS(
        "args => {
          const row = args.table.getCellOriginRecord(args.col, args.row);
          return row && row.mass > 5000 ? '#FFE3E3' : '#FFF';
        }"
      )
    )
  )
)
```

### Marking cells

`marked` adds a small triangle in the corner of cells:

``` r

vtable(
  peng,
  columns = vcolumns(
    bill_length = vcol_props(
      style = list(
        marked = JS("args => args.dataValue !== null && args.dataValue < 40")
      )
    )
  )
)
```

### With formatted values

Conditions use values from data, so they can be combined with `format`,
and they still apply after sorting, filtering or editing:

``` r

balance <- data.frame(
  account = c("Sales", "Marketing", "R&D", "Support"),
  variation = c(0.125, -0.042, 0.31, -0.18)
)
vtable(
  balance,
  columns = vcolumns(
    variation = vcol_props(
      format = format_percent(digits = 1, options = list(signDisplay = "always")),
      style = list(
        color = JS("args => args.dataValue < 0 ? '#C92A2A' : '#2B8A3E'"),
        textAlign = "right"
      )
    )
  ),
  editable = TRUE,
  height = 210
)
```

## Putting it together

A report with a total row, grouped headers, a minimal theme, conditional
colors and a mark on margins below 10%:

``` r

report <- data.frame(
  region = c("Europe", "North America", "Asia", "Rest of the world", "Total"),
  revenue_2023 = c(4210000, 3875000, 2140000, 640000, 10865000),
  revenue_2024 = c(4655000, 3790000, 2718000, 652000, 11815000),
  margin = c(0.231, 0.184, 0.265, 0.092, 0.216)
)
report$variation <- report$revenue_2024 / report$revenue_2023 - 1

euros <- format_currency("EUR", digits = 0, locale = "en-IE")
percent <- format_percent(digits = 1, locale = "en-US")
percent_sign <- format_percent(digits = 1, locale = "en-US", options = list(signDisplay = "always"))

is_total <- "args => {
  const row = args.table.getCellOriginRecord(args.col, args.row);
  return row && row.region === 'Total' ? '%s' : '%s';
}"

vtable(
  report,
  sort = FALSE,
  columns = vcolumns(
    region = vcol_props(title = "Region", width = 180, style = list(textAlign = "left")),
    revenue_2023 = vcol_props(title = "2023", format = euros),
    revenue_2024 = vcol_props(title = "2024", format = euros),
    variation = vcol_props(
      title = "Variation",
      format = percent_sign,
      style = list(color = JS("args => args.dataValue < 0 ? '#C92A2A' : '#2B8A3E'"))
    ),
    margin = vcol_props(
      title = "Margin",
      format = percent,
      style = list(
        marked = JS("args => args.dataValue < 0.1")
      )
    ),
    .default_col_props = vcol_props(
      width = 130,
      style = list(
        textAlign = "right",
        fontWeight = JS(sprintf(is_total, "bold", "normal")),
        bgColor = JS(sprintf(is_total, "#F1F3F5", "#FFFFFF"))
      ),
      header_style = list(textAlign = "center")
    ),
    .groups = list(Revenue = c("revenue_2023", "revenue_2024", "variation"))
  ),
  theme = vtable_theme("simplify"),
  height = 290
)
```
