# Get started with vtabler

``` r

library(vtabler)
library(palmerpenguins)
#> 
#> Attaching package: 'palmerpenguins'
#> The following objects are masked from 'package:datasets':
#> 
#>     penguins, penguins_raw
```

## Basic usage

Create a table with
[`vtable()`](https://dreamrs.github.io/vtabler/reference/vtable.md):

``` r

vtable(penguins)
```

### Width mode

Default width mode is ‘standard’ (use the width specified by the width
property as the column width), an alternative is ‘autoWidth’ (Calculate
column width automatically based on the width of the column header and
body cells content, ignoring the width property settings).

``` r

vtable(penguins, width_mode = "autoWidth")
```

### Column configuration

Use
[`vcolumns()`](https://dreamrs.github.io/vtabler/reference/vcolumns.md)
to configure columns:

``` r

vtable(
  penguins, 
  columns = vcolumns(
    species = vcol_props(
      title = "Species",
      sort = FALSE,
      width = 200
    )
  )
)
```

By default all columns are displayed, you can restrict this to columns
with a configuration:

``` r

vtable(
  penguins, 
  columns = vcolumns(
    species = vcol_props(title = "Species"),
    bill_length_mm = vcol_props(title = "Bill length"),
    .include_all_columns = FALSE
  )
)
```

You can use a default configuration for all columns:

``` r

vtable(
  penguins, 
  columns = vcolumns(
    species = vcol_props(title = "Species"),
    .default_col_props = vcol_props(style = list(textAlign = "center"))
  )
)
```

### Options of VTable

Arguments of functions are written in snake case (`frozen_col_count`,
`header_style`). Other options of VTable can be used with their
JavaScript names: those of
[`ListTable`](https://visactor.io/vtable/option/ListTable) in
[`vtable()`](https://dreamrs.github.io/vtabler/reference/vtable.md),
those of columns in
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md),
and properties in lists such as `style`:

``` r

vtable(
  penguins,
  frozen_col_count = 1,           # argument of vtable()
  defaultHeaderRowHeight = 60,    # option of VTable
  columns = vcolumns(
    species = vcol_props(header_style = list(bgColor = "#D0EBFF"))
  )
)
```

## Grouped headers

Group several columns under a common header with `.groups`:

``` r

vtable(
  penguins,
  columns = vcolumns(
    .groups = list(
      Bill = c("bill_length_mm", "bill_depth_mm"),
      Body = c("flipper_length_mm", "body_mass_g")
    )
  )
)
```

## Formats and styles

Format numbers and dates with
[`format_number()`](https://dreamrs.github.io/vtabler/reference/format-values.md),
[`format_percent()`](https://dreamrs.github.io/vtabler/reference/format-values.md),
[`format_currency()`](https://dreamrs.github.io/vtabler/reference/format-values.md)
and
[`format_date()`](https://dreamrs.github.io/vtabler/reference/format-values.md),
and set the style of cells with `style`, where properties can be
JavaScript functions evaluated for each cell:

``` r

vtable(
  penguins,
  columns = vcolumns(
    bill_length_mm = vcol_props(format = format_number(digits = 1, suffix = " mm")),
    body_mass_g = vcol_props(
      format = format_number(suffix = " g"),
      style = list(
        color = JS("args => args.dataValue > 4500 ? '#C0392B' : '#000'")
      )
    )
  )
)
```

Conditions on several columns, colors of rows and color scales are
described in the article [Formatting values, cells and
rows](https://dreamrs.github.io/vtabler/articles/formatting.html).

## Cell types and icons

Columns can display progress bars, sparklines, links, images or
checkboxes with `vcol_*()` functions, and icons can be added in cells
and headers (see
[`?icon_svg`](https://dreamrs.github.io/vtabler/reference/icons.md)), or
in a column of buttons with
[`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md):

``` r

vtable(
  penguins[, c("species", "island", "body_mass_g", "year")],
  columns = vcolumns(
    species = vcol_link(template = "https://en.wikipedia.org/wiki/{species}_penguin"),
    body_mass_g = vcol_progressbar(title = "Body mass", bar_color = "#5470c6"),
    year = vcol_props(header_icon = icon_text("?", tooltip = "Year of the study"))
  )
)
```

See the article [Rich
cells](https://dreamrs.github.io/vtabler/articles/rich-cells.html) for
other examples, and the
[gallery](https://dreamrs.github.io/vtabler/articles/gallery.html) for
complete tables.

## Sorting and filtering

Tables are sortable by default, use `sort = FALSE` in
[`vtable()`](https://dreamrs.github.io/vtabler/reference/vtable.md) or
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md)
to disable it, and `sort_state` to define the initial order. With
`column_filters = TRUE`, an icon in headers opens a filter adapted to
the type of each column:

``` r

vtable(
  penguins[, c("species", "island", "bill_length_mm", "sex")],
  sort_state = list(field = "bill_length_mm", order = "desc"),
  column_filters = TRUE
)
```

See the article [Sorting and
filtering](https://dreamrs.github.io/vtabler/articles/sort-filter.html)
to choose filters and translate labels.

## Themes

Use one of VTable’s built-in themes (`"default"`, `"arco"`, `"bright"`,
`"dark"`, `"simplify"`), or customize one with
[`vtable_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_theme.md):

``` r

vtable(
  penguins,
  theme = vtable_theme(
    header_bg_color = "#112446",
    header_color = "#FFF",
    stripe_color = "#F4F6FA",
    accent = "#E8590C"
  )
)
```

``` r

vtable(penguins, theme = vtable_theme("dark", accent = "#FFC107"))
```

With `vtable_theme("bootstrap")`, colors and font come from the page’s
Bootstrap theme (for example one defined with {bslib} in Shiny, R
Markdown or Quarto), and the table follows dark mode toggles such as
[`bslib::input_dark_mode()`](https://rstudio.github.io/bslib/reference/input_dark_mode.html).

To use the same theme for every table, set it once:

``` r

options(vtabler.theme = vtable_theme("bootstrap"))
```

## Editing

With `editable = TRUE`, double-click a cell to edit it. The editor
depends on the type of each column, and values can also be pasted from a
spreadsheet:

``` r

vtable(penguins, editable = TRUE)
```

Editors can be chosen by column with `editor` in
[`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md),
see [`?editors`](https://dreamrs.github.io/vtabler/reference/editors.md)
and the article [Editing
tables](https://dreamrs.github.io/vtabler/articles/editing.html).

## Shiny

Use
[`vtableOutput()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
and
[`renderVtable()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
in Shiny applications. Actions of the user are available as inputs (see
[`?vtableOutput`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
for the complete list), and
[`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md)
updates a table without rendering it again:

``` r

library(shiny)

ui <- fluidPage(
  actionButton("clear", "Clear selection"),
  vtableOutput("table"),
  verbatimTextOutput("selected")
)

server <- function(input, output, session) {
  rv <- reactiveValues(data = penguins)

  output$table <- renderVtable({
    vtable(isolate(rv$data), selection = "checkbox", editable = TRUE)
  })

  observeEvent(input$table_edit, {
    rv$data <- vtable_edit_data(rv$data, input$table_edit)
  })

  observeEvent(input$clear, {
    vtable_clear_selection(vtableProxy("table"))
  })

  output$selected <- renderPrint({
    rv$data[input$table_selection, ]
  })
}

shinyApp(ui, server)
```

The article [Using vtabler in
Shiny](https://dreamrs.github.io/vtabler/articles/shiny.html) lists all
inputs and shows a complete application.

## Large data

VTable only draws visible cells, so tables with hundreds of thousands of
rows stay fluid. All data is still sent to the browser: for very large
data, prefer filtering or aggregating in R before. See the article
[Large data](https://dreamrs.github.io/vtabler/articles/large-data.html)
for more tips.
