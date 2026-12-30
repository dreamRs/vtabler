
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
#' @param group_by Enable the group display function to display the hierarchical structure of the group fields in the data.
#'  The value is the group field name, which can be configured as one field or an array of multiple fields.
#' @param selection Selection mode for rows: `"checkbox"` (multiple) or `"radio"` (single).
#'  In shiny application, retrieve selection through `input$<outputId>_selection`:
#'  the indices of selected rows in `data` (not affected by sorting or grouping).
#' @param show_header Whether to display the table header.
#' @param transpose Whether to transpose, default is false.
#' @param frozen_col_count The number of frozen columns.
#' @param frozen_row_count The number of frozen columns(including the header).
#' @param right_frozen_col_count Freeze Columns Right.
#' @param width_mode Table column width calculation mode, can be 'standard' (standard mode),
#'  'adaptive' (container width adaptive mode) or 'autoWidth' (automatic width mode), default is 'standard'.
#'   * 'standard': Use the width specified by the width property as the column width.
#'   * 'adaptive': Use the width of the table container to allocate column width.
#'   * 'autoWidth': Calculate column width automatically based on the width of the column header and body cells content, ignoring the width property settings.
#' @param height_mode The calculation mode of table row height, which can be 'standard' (standard mode),
#'  'adaptive' (adaptive container height mode) or 'autoHeight' (automatic row height mode), the default is 'standard'.
#'   * 'standard': use `default_row_height` and `defaultHeaderRowHeight` as row height.
#'   * 'adaptive': Use the height of the container to assign the height of each row.
#'   * 'autoHeight': Automatically calculate line height based on content, based on fontSize and lineHeight(font height)，include padding.
#'    The related collocation setting item auto_wrap_text automatically wraps the line, and the line height can be calculated according to the content of
#'    the multi-line text after the line wrap.
#' @param auto_wrap_text Whether to automatically wrap text.
#' @param auto_fill_width The configuration item auto_fill_width is used to control whether to automatically fill the container width.
#'  Different from the effect of adaptive adaptive container of width mode width_mode, auto_fill_width controls that only when the number of columns is small,
#'  the table can automatically fill the width of the container, but when the number of columns exceeds the container, according to the actual situation
#'  A scroll bar can appear to set the column width.
#' @param auto_fill_height The configuration item auto_fill_height is used to control whether to automatically fill the container height.
#'  Different from the effect of adaptive adaptive container of height mode height_mode, auto_fill_height controls that only when the number of rows is small,
#'  the table can automatically fill the height of the container, but when the number of rows exceeds the container, according to the actual situation
#'  A scroll bar can appear to set the row height.
#' @param enable_tree_stick_cell Enable the group title sticking function.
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
#' @param sort_state Initial sort: a `list` with the variable (`field`) and the order (`"asc"` or `"desc"`),
#'  e.g. `list(field = "mpg", order = "desc")`, or a `list` of such lists to sort by several variables.
#' @param default_row_height Height of rows in pixels, by default 40.
#' @param ... Additional options passed to VTable `ListTable`, with their JavaScript names, see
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
#' @examplesIf requireNamespace("palmerpenguins", quietly = TRUE)
#' library(palmerpenguins)
#'
#' # Default table
#' vtable(penguins)
#'
#'
#' ## Columns configuration
#' # Configure specific column
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     species = vcol_props(
#'       title = "Species",
#'       sort = FALSE,
#'       width = 200
#'     )
#'   )
#' )
#'
#' # Display only columns specified
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     species = vcol_props(title = "Species"),
#'     bill_length_mm = vcol_props(title = "Bill length"),
#'     .include_all_columns = FALSE
#'   )
#' )
#'
#' # Use default properties for columns
#' vtable(
#'   penguins,
#'   columns = vcolumns(
#'     species = vcol_props(title = "Species"),
#'     .default_col_props = vcol_props(sort = FALSE)
#'   )
#' )
#'
#'
#' ## Table options
#'
#' # Adjust columns width
#' vtable(penguins, width_mode = "autoWidth")
#'
#' # Group by a column
#' vtable(penguins, group_by = "species")
vtable <- function(data,
                   columns = vcolumns(),
                   sort = TRUE,
                   group_by = NULL,
                   selection = NULL,
                   show_header = TRUE,
                   transpose = FALSE,
                   frozen_col_count = 0,
                   frozen_row_count = 0,
                   right_frozen_col_count = 0,
                   width_mode = c("standard", "adaptive", "autoWidth"),
                   height_mode = c("standard", "adaptive", "autoHeight"),
                   auto_wrap_text = FALSE,
                   auto_fill_width = TRUE,
                   auto_fill_height = FALSE,
                   enable_tree_stick_cell = FALSE,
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
                   sort_state = NULL,
                   default_row_height = NULL,
                   ...,
                   width = NULL,
                   height = NULL,
                   elementId = NULL) {
  args <- old_names(list(...))
  data_orig <- as.data.frame(data)
  data <- process_data(data)
  check_group_by(group_by, data)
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
  if (!is.null(context_menu))
    stopifnot("'context_menu' must be created with `vtable_context_menu()`." = inherits(context_menu, "vtabler_context_menu"))
  export_excel <- isTRUE(export_excel) || menu_has(context_menu, "export_excel")
  x <- list(
    specs = dropNulls(c(list(
      records = add_rowid(data),
      columns = cols,
      groupBy = group_by,
      showHeader = show_header,
      transpose = transpose,
      frozenColCount = frozen_col_count,
      frozenRowCount = frozen_row_count,
      rightFrozenColCount = right_frozen_col_count,
      widthMode = match.arg(width_mode),
      heightMode = match.arg(height_mode),
      autoWrapText = auto_wrap_text,
      autoFillWidth = auto_fill_width,
      autoFillHeight = auto_fill_height,
      enableTreeStickCell = enable_tree_stick_cell,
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
      sortState = sort_state,
      defaultRowHeight = default_row_height
    ), args)),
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

