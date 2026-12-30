
#' @title Create interactive tables with VTable
#'
#' @description
#' VTable is a table component library, see more about it here : [https://www.visactor.io/vtable](https://www.visactor.io/vtable).
#'
#' @param data A `data.frame` to be represented in the table. Row names are not displayed, to keep them add
#'  a column, e.g. `cbind(model = rownames(mtcars), mtcars)`. Date-times (`POSIXct`) are displayed in their
#'  own time zone, use [format_date()] to change it.
#' @param columns Default columns configuration list, see [vcolumns()] or examples.
#' @param sort Enable columns sorting.
#' @param groupBy Enable the group display function to display the hierarchical structure of the group fields in the data.
#'  The value is the group field name, which can be configured as one field or an array of multiple fields.
#' @param selection Selection mode for rows: `"checkbox"` (multiple) or `"radio"` (single).
#'  In shiny application, retrieve selection through `input$<outputId>_selection`:
#'  the indices of selected rows in `data` (not affected by sorting or grouping).
#' @param showHeader Whether to display the table header.
#' @param transpose Whether to transpose, default is false.
#' @param frozenColCount The number of frozen columns.
#' @param frozenRowCount The number of frozen columns(including the header).
#' @param rightFrozenColCount Freeze Columns Right.
#' @param widthMode Table column width calculation mode, can be 'standard' (standard mode),
#'  'adaptive' (container width adaptive mode) or 'autoWidth' (automatic width mode), default is 'standard'.
#'   * 'standard': Use the width specified by the width property as the column width.
#'   * 'adaptive': Use the width of the table container to allocate column width.
#'   * 'autoWidth': Calculate column width automatically based on the width of the column header and body cells content, ignoring the width property settings.
#' @param heightMode The calculation mode of table row height, which can be 'standard' (standard mode),
#'  'adaptive' (adaptive container height mode) or 'autoHeight' (automatic row height mode), the default is 'standard'.
#'   * 'standard': use defaultRowHeight and defaultHeaderRowHeight as row height.
#'   * 'adaptive': Use the height of the container to assign the height of each row.
#'   * 'autoHeight': Automatically calculate line height based on content, based on fontSize and lineHeight(font height)，include padding.
#'    The related collocation setting item autoWrapText automatically wraps the line, and the line height can be calculated according to the content of
#'    the multi-line text after the line wrap.
#' @param autoWrapText Whether to automatically wrap text.
#' @param autoFillWidth The configuration item autoFillWidth is used to control whether to automatically fill the container width.
#'  Different from the effect of adaptive adaptive container of width mode widthMode, autoFillWidth controls that only when the number of columns is small,
#'  the table can automatically fill the width of the container, but when the number of columns exceeds the container, according to the actual situation
#'  A scroll bar can appear to set the column width.
#' @param autoFillHeight The configuration item autoFillHeight is used to control whether to automatically fill the container height.
#'  Different from the effect of adaptive adaptive container of height mode heightMode, autoFillHeight controls that only when the number of rows is small,
#'  the table can automatically fill the height of the container, but when the number of rows exceeds the container, according to the actual situation
#'  A scroll bar can appear to set the row height.
#' @param enableTreeStickCell Enable the group title sticking function.
#' @param theme Table theme: the name of a built-in theme (`"default"`, `"arco"`, `"bright"`, `"dark"`, `"simplify"`),
#'  `"bootstrap"` to use colors of the page, a theme created with [vtable_theme()],
#'  or a `list` of theme properties, see [online documentation](https://visactor.io/vtable/option/ListTable#theme).
#'  Default theme for all tables can be set with `options(vtabler.theme = ...)`.
#' @param editable Make all columns editable, with an editor chosen according to the type of each column
#'  (see [editors]). Use `editor` in [vcol_props()] to make only some columns editable.
#'  In Shiny, edits are sent to `input$<outputId>_edit`, see [vtable_edit_data()].
#' @param edit_trigger How to start editing a cell: `"doubleclick"` (default), `"click"`, `"keydown"`
#'  (start typing on a selected cell) or `"api"`. Several values can be used.
#' @param paste Allow pasting values (e.g. copied from a spreadsheet) in editable cells, with `Ctrl+V`.
#'  Pasted values are converted and validated like values entered in editors.
#' @param fill_handle Display a fill handle on selected cells, to copy values to adjacent editable cells
#'  by dragging it, like in a spreadsheet.
#' @param undo Allow to undo and redo edits with `Ctrl+Z` and `Ctrl+Y` (or `Ctrl+Shift+Z`), when the table
#'  is editable. Edits restored are sent to `input$<outputId>_edit`. History is cleared when rows are added
#'  or deleted, or when data is updated.
#' @param context_menu A menu displayed with a right click, see [vtable_context_menu()].
#' @param export_excel Load the library needed to export data as Excel files (about 1 MB),
#'  with [vtable_export()]. Automatically loaded if the context menu has an `"export_excel"` item.
#' @param column_filters Display filters in the header of all columns, with a control depending on
#'  the type of each column (slider for numbers, list of values, text search, range of dates),
#'  see [column-filters].
#' @param filter_labels Text of filters, a named list to replace default (English) labels:
#'  `search`, `select_all`, `missing`, `contains`, `min`, `max`, `from`, `to`, `reset`, `no_values`.
#' @param excel_keyboard Use the keyboard like in a spreadsheet, when the table is editable: typing on a
#'  selected cell starts editing it (`"keydown"` is added to `edit_trigger`), `Enter`, `Tab` and arrow keys
#'  validate the value and move to the next cell, and `Delete` or `Backspace` clear selected editable cells
#'  (cleared values are sent as missing values in `input$<outputId>_edit`).
#'  `Shift+Enter` and `Shift+Tab` move backwards, and `Shift+Enter` adds a new line in text areas ([editor_textarea()]).
#'  Arrow keys validate the value only when editing was started by typing (otherwise they move the cursor).
#' @param ... Additional options passed to VTable `ListTable`, see
#'  [https://www.visactor.io/vtable/option/ListTable](https://www.visactor.io/vtable/option/ListTable)
#'  (e.g. `maintainedColumnCount` for wide tables, see the article
#'  [Large data](https://dreamrs.github.io/vtabler/articles/large-data.html)).
#'
#' @inheritParams htmlwidgets::createWidget
#'
#' @note
#' This function allow you to use JavaScript function `VTable` directly,
#'  see [https://visactor.io/vtable/option/ListTable](https://visactor.io/vtable/option/ListTable) for how to specify options.
#'
#' @return A [vtable()] `htmlwidget` object.
#'
#' @importFrom htmlwidgets createWidget sizingPolicy
#'
#' @export
#'
#' @example examples/vtable.R
vtable <- function(data,
                   columns = vcolumns(),
                   sort = TRUE,
                   groupBy = NULL,
                   selection = NULL,
                   showHeader = TRUE,
                   transpose = FALSE,
                   frozenColCount = 0,
                   frozenRowCount = 0,
                   rightFrozenColCount = 0,
                   widthMode = c("standard", "adaptive", "autoWidth"),
                   heightMode = c("standard", "adaptive", "autoHeight"),
                   autoWrapText = FALSE,
                   autoFillWidth = TRUE,
                   autoFillHeight = FALSE,
                   enableTreeStickCell = FALSE,
                   theme = getOption("vtabler.theme"),
                   editable = FALSE,
                   edit_trigger = "doubleclick",
                   paste = TRUE,
                   fill_handle = FALSE,
                   undo = TRUE,
                   context_menu = NULL,
                   export_excel = FALSE,
                   column_filters = FALSE,
                   filter_labels = NULL,
                   excel_keyboard = FALSE,
                   ...,
                   width = NULL,
                   height = NULL,
                   elementId = NULL) {
  data_orig <- as.data.frame(data)
  data <- process_data(data)
  check_group_by(groupBy, data)
  cols <- process_columns(data, columns, sort = sort, selection = selection)
  cols <- process_editors(cols, data_orig, editable = editable)
  cols <- process_filters(cols, data_orig, column_filters = column_filters)
  filtering <- has_filters(cols)
  if (!is.null(filter_labels))
    stopifnot("'filter_labels' must be a named list or character vector." = is_named(filter_labels))
  editing <- has_editors(cols)
  edit_trigger <- match.arg(edit_trigger, c("doubleclick", "click", "keydown", "api"), several.ok = TRUE)
  excel_keyboard <- editing && isTRUE(excel_keyboard)
  if (excel_keyboard)
    edit_trigger <- union(edit_trigger, "keydown")
  args <- list(...)
  if (!is.null(context_menu))
    stopifnot("'context_menu' must be created with `vtable_context_menu()`." = inherits(context_menu, "vtabler_context_menu"))
  export_excel <- isTRUE(export_excel) || menu_has(context_menu, "export_excel")
  x <- list(
    specs = list_(
      records = add_rowid(data),
      columns = cols,
      groupBy = groupBy,
      showHeader = showHeader,
      transpose = transpose,
      frozenColCount = frozenColCount,
      frozenRowCount = frozenRowCount,
      rightFrozenColCount = rightFrozenColCount,
      widthMode = match.arg(widthMode),
      heightMode = match.arg(heightMode),
      autoWrapText = autoWrapText,
      autoFillWidth = autoFillWidth,
      autoFillHeight = autoFillHeight,
      enableTreeStickCell = enableTreeStickCell,
      theme = process_theme(theme),
      editCellTrigger = if (editing) edit_trigger,
      keyboardOptions = if (editing && is.null(args$keyboardOptions)) {
        list(
          editCellOnEnter = TRUE,
          moveFocusCellOnTab = TRUE,
          copySelected = TRUE,
          pasteValueToCell = isTRUE(paste)
        )
      },
      excelOptions = if (editing && isTRUE(fill_handle) && is.null(args$excelOptions)) {
        list(fillHandle = TRUE)
      },
      ...
    ),
    selectionField = if (!is.null(selection)) selection_field,
    rowidField = rowid_field,
    fieldTypes = get_field_types(data_orig),
    undo = (editing || has_checkboxes(cols)) && isTRUE(undo),
    excelKeyboard = excel_keyboard,
    contextMenu = if (!is.null(context_menu)) list(items = context_menu$items),
    export = if (!is.null(context_menu)) context_menu$export,
    columnFilters = filtering,
    filterLabels = if (filtering) modifyList(filter_labels_default, as.list(filter_labels %||% list()))
  )
  # records are serialized column-wise (faster and smaller than one object per row),
  # rows are rebuilt in the browser
  attr(x, "TOJSON_ARGS") <- list(dataframe = "columns")
  createWidget(
    name = "vtable",
    x = x,
    width = width,
    height = height,
    package = "vtabler",
    elementId = elementId,
    dependencies = if (export_excel) list(excel_dependency()),
    sizingPolicy = sizingPolicy(
      defaultWidth = "100%",
      defaultHeight = "100%",
      viewer.defaultHeight = "100%",
      viewer.defaultWidth = "100%",
      knitr.figure = FALSE,
      knitr.defaultWidth = "100%",
      knitr.defaultHeight = "400px",
      browser.fill = TRUE,
      viewer.suppress = FALSE,
      browser.external = TRUE,
      padding = 0
    )
  )
}

