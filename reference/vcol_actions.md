# Actions column

A column of clickable icons, e.g. to edit or delete a row.

## Usage

``` r
vcol_actions(..., title = NULL, width = NULL)
```

## Arguments

- ...:

  Named icons, see
  [`icon_svg()`](https://dreamrs.github.io/vtabler/reference/icons.md).
  Names are sent to the server when icons are clicked. Other named
  arguments are properties of the column, see
  [`vcol_props()`](https://dreamrs.github.io/vtabler/reference/vcol_props.md).

- title:

  Header name.

- width:

  Width of the column, by default it depends on the size of icons.

## Value

A named `list` that can be used in
[`vcolumns()`](https://dreamrs.github.io/vtabler/reference/vcolumns.md).

## Details

Clicks are sent to the server as `input$<outputId>_icon_click`, a list
with `row` (index in the original data), `field` (name of the column)
and `name` (name of the icon).

The column does not have to be in the data. It is not editable, and is
not exported.

## See also

Other columns types:
[`vcol_checkbox()`](https://dreamrs.github.io/vtabler/reference/vcol_checkbox.md),
[`vcol_image()`](https://dreamrs.github.io/vtabler/reference/vcol_image.md),
[`vcol_link()`](https://dreamrs.github.io/vtabler/reference/vcol_link.md),
[`vcol_progressbar()`](https://dreamrs.github.io/vtabler/reference/vcol_progressbar.md),
[`vcol_sparkline()`](https://dreamrs.github.io/vtabler/reference/vcol_sparkline.md)

## Examples

``` r
vtable(
  data.frame(name = c("A", "B"), value = 1:2),
  columns = vcolumns(
    actions = vcol_actions(
      edit = icon_text("Edit", color = "#1c7ed6"),
      delete = icon_text("Delete", color = "#e03131")
    )
  )
)

{"x":{"specs":{"records":{"name":["A","B"],"value":[1,2],".vtabler_rowid":[1,2]},"columns":[{"field":"name","title":"name","sort":true},{"field":"value","title":"value","sort":true},{"field":"actions","title":"actions","sort":false,"icon":[{"cursor":"pointer","marginLeft":6,"marginRight":6,"type":"text","content":"Edit","style":{"fill":"#1c7ed6","underline":0,"fontSize":14},"vtabler_clickable":true,"positionType":"left","name":"edit"},{"cursor":"pointer","marginLeft":6,"marginRight":6,"type":"text","content":"Delete","style":{"fill":"#e03131","underline":0,"fontSize":14},"vtabler_clickable":true,"positionType":"left","name":"delete"}],"vtablerActions":true,"width":144}],"showHeader":true,"transpose":false,"frozenColCount":0,"frozenRowCount":0,"rightFrozenColCount":0,"widthMode":"standard","heightMode":"standard","autoWrapText":false,"autoFillWidth":true,"autoFillHeight":false,"enableTreeStickCell":false},"selectionField":null,"rowidField":".vtabler_rowid","fieldTypes":{"name":"character","value":"integer"},"undo":false,"excelKeyboard":false,"contextMenu":null,"export":null,"columnFilters":false,"filterLabels":null},"evals":[],"jsHooks":[]}
if (interactive()) {
  library(shiny)

  ui <- fluidPage(vtableOutput("table"))

  server <- function(input, output, session) {
    rv <- reactiveValues(data = data.frame(name = LETTERS[1:5], value = 1:5))

    output$table <- renderVtable({
      vtable(
        isolate(rv$data),
        columns = vcolumns(
          actions = vcol_actions(delete = icon_text("Delete", color = "#e03131"))
        )
      )
    })

    observeEvent(input$table_icon_click, {
      click <- input$table_icon_click
      if (click$name == "delete") {
        rv$data <- rv$data[-click$row, ]
        vtable_delete_rows(vtableProxy("table"), click$row)
      }
    })
  }

  shinyApp(ui, server)
}
```
