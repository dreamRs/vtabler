# vtabler

> Interactive tables in R with the JavaScript library
> [VTable](https://www.visactor.io/vtable) from VisActor.

VTable draws tables on a canvas and only renders visible cells, so
tables with hundreds of thousands of rows stay fluid. {vtabler} brings
it to R Markdown, Quarto and Shiny: formatting, cell types (progress
bars, sparklines, images, links, checkboxes), icons, grouped headers,
themes, column filters, selection and editing, with a Shiny proxy to
update tables from the server.

Documentation and examples: <https://dreamrs.github.io/vtabler/>

## Installation

Install the development version from
[GitHub](https://github.com/dreamRs/vtabler) with:

``` r

# install.packages("remotes")
remotes::install_github("dreamRs/vtabler")
```

## Example

``` r

library(vtabler)
library(palmerpenguins)

vtable(
  penguins,
  columns = vcolumns(
    species = vcol_props(title = "Species"),
    island = vcol_props(title = "Island"),
    bill_length_mm = vcol_props(title = "Bill length", format = format_number(digits = 1, suffix = " mm")),
    flipper_length_mm = vcol_props(title = "Flipper", format = format_number(suffix = " mm")),
    body_mass_g = vcol_progressbar(title = "Body mass", min = 2500, max = 6500, bar_color = "#5470c6"),
    .include_all_columns = FALSE
  ),
  selection = "checkbox",
  column_filters = TRUE
)
```

![A vtabler table with selection checkboxes, formatted values, a
progress bar column and the range filter of a
column](reference/figures/README-table.png)

A vtabler table with selection checkboxes, formatted values, a progress
bar column and the range filter of a column

## Features

- **Columns**: titles, widths, sorting and formatting of numbers,
  percentages, currencies and dates with
  [`vcolumns()`](https://dreamrs.github.io/vtabler/reference/vcolumns.md),
  [`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md)
  and `format_*()` functions; grouped headers; conditional styles.
- **Cell types**:
  [`vcol_progressbar()`](https://dreamrs.github.io/vtabler/reference/vcol_progressbar.md),
  [`vcol_sparkline()`](https://dreamrs.github.io/vtabler/reference/vcol_sparkline.md),
  [`vcol_image()`](https://dreamrs.github.io/vtabler/reference/vcol_image.md),
  [`vcol_link()`](https://dreamrs.github.io/vtabler/reference/vcol_link.md)
  and
  [`vcol_checkbox()`](https://dreamrs.github.io/vtabler/reference/vcol_checkbox.md).
- **Icons**: icons, avatars and texts in cells and headers
  ([`icon_svg()`](https://dreamrs.github.io/vtabler/reference/icons.md),
  [`icon_image()`](https://dreamrs.github.io/vtabler/reference/icons.md),
  [`icon_text()`](https://dreamrs.github.io/vtabler/reference/icons.md)),
  and columns of action buttons with
  [`vcol_actions()`](https://dreamrs.github.io/vtabler/reference/vcol_actions.md).
- **Themes**: VTable’s built-in themes, or your own with
  [`vtable_theme()`](https://dreamrs.github.io/vtabler/reference/vtable_theme.md),
  including a `"bootstrap"` theme that follows {bslib} themes and dark
  mode.
- **Filters**: filters in column headers (`column_filters = TRUE`) with
  range sliders for numbers and dates, lists of values and text search,
  or filters applied from R with
  [`vtable_filter()`](https://dreamrs.github.io/vtabler/reference/vtable_filter.md).
- **Selection**: rows selected with checkboxes or radio buttons
  (`selection`).
- **Editing**: editable cells with inputs, lists, dates and text areas
  (`editable = TRUE`), copy and paste, fill handle, undo and redo, rows
  added or deleted, a context menu
  ([`vtable_context_menu()`](https://dreamrs.github.io/vtabler/reference/vtable_context_menu.md))
  and export to CSV or Excel.

## Shiny

Use
[`vtableOutput()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md)
and
[`renderVtable()`](https://dreamrs.github.io/vtabler/reference/vtable-shiny.md).
Clicks, selection, edits, sorting and filters are sent to the server
(`input$<outputId>_click`, `input$<outputId>_selection`,
`input$<outputId>_edit`, …), and
[`vtableProxy()`](https://dreamrs.github.io/vtabler/reference/vtableProxy.md)
updates an existing table without rendering it again:

``` r

library(shiny)
library(vtabler)

ui <- fluidPage(
  actionButton("add", "Add a row"),
  vtableOutput("table")
)

server <- function(input, output, session) {
  rv <- reactiveValues(data = data.frame(task = c("Write", "Review"), hours = c(3, 1)))

  output$table <- renderVtable({
    vtable(isolate(rv$data), editable = TRUE)
  })

  # apply edits made in the table to the data
  observeEvent(input$table_edit, {
    rv$data <- vtable_edit_data(rv$data, input$table_edit)
  })

  # add a row in the data and in the table
  observeEvent(input$add, {
    new <- data.frame(task = "New task", hours = 0)
    rv$data <- insert_rows(rv$data, new)
    vtable_add_rows(vtableProxy("table"), new)
  })
}

shinyApp(ui, server)
```

## Large data

A table of 1 million rows and 8 columns is displayed in less than a
second and scrolls at 60 frames per second. See the article [Large
data](https://dreamrs.github.io/vtabler/articles/large-data.html) for
tips on sorting, updating and wide tables.

## Development

JavaScript sources are in `srcjs/` and bundled with webpack in
`inst/htmlwidgets/`:

``` bash
npm install
npm run production   # or npm run development / npm run watch
```

Please note that {vtabler} is still experimental: functions and
arguments may change.
