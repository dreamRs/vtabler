# Shiny app used by browser tests: one case by feature, e.g. http://127.0.0.1:8765/?case=edit
# Each case is a list with:
#  * data: the data.frame, updated with edits and rows added or deleted
#  * table: a function of data returning the table
#  * actions: functions of a proxy, called from tests with `run(page, "name")`
#  * ui, server: other outputs (optional)

library(shiny)
library(vtabler)

df <- data.frame(
  id = 1:8,
  group = rep(c("a", "b"), 4),
  value = c(5, 3, 8, 1, 9, 2, 7, 4)
)

df_types <- data.frame(
  text = c("a", "b", NA),
  number = c(1.5, 2.5, NA),
  level = factor(c("x", "y", NA), levels = c("x", "y", "z")),
  flag = c(TRUE, FALSE, NA),
  day = as.Date(c("2024-01-01", "2024-05-06", NA)),
  note = c("n1", "n2", NA),
  fixed = c("k1", "k2", "k3")
)
edit_columns <- vcolumns(
  text = vcol_props(editor = editor_input()),
  number = vcol_props(editor = editor_input(validate = "value => value === null || value >= 0")),
  level = vcol_props(editor = editor_list()),
  flag = vcol_props(editor = editor_list()),
  day = vcol_props(editor = editor_date()),
  note = vcol_props(editor = editor_textarea())
)

square_svg <- function(color) {
  sprintf('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="%s"/></svg>', color)
}
square <- function(color) paste0("data:image/svg+xml;utf8,", URLencode(square_svg(color), reserved = TRUE))

cases <- list(

  proxy = list(
    data = df,
    table = function(data) vtable(data),
    actions = list(
      sort = function(p) vtable_sort(p, "value", "desc"),
      filter = function(p) vtable_filter(p, group = "b"),
      update_data = function(p) vtable_update_data(p, df[1:3, ]),
      update_cells = function(p) vtable_update_cells(p, 2, "value", 333),
      add_rows = function(p) vtable_add_rows(p, data.frame(id = 99L, group = "a", value = 0), position = 2),
      delete_rows = function(p) vtable_delete_rows(p, c(1, 3))
    )
  ),

  selection = list(
    data = df,
    table = function(data) vtable(data, selection = "checkbox", column_filters = TRUE),
    actions = list(
      select = function(p) vtable_select(p, c(2, 4)),
      clear = function(p) vtable_clear_selection(p),
      filter = function(p) vtable_filter(p, group = "b"),
      update_data = function(p) vtable_update_data(p, df[1:4, ]),
      delete_rows = function(p) vtable_delete_rows(p, c(1, 3))
    )
  ),

  selection_radio = list(
    data = df,
    table = function(data) vtable(data, selection = "radio"),
    actions = list(select = function(p) vtable_select(p, 3))
  ),

  # table rendered from its own selection
  selection_loop = list(
    data = df,
    table = function(data) {
      input <- getDefaultReactiveDomain()$input
      input$tab_selection
      input$tab_filters
      vtable(data, selection = "checkbox", column_filters = TRUE)
    }
  ),

  selection_large = list(
    data = data.frame(id = seq_len(1e5)),
    table = function(data) vtable(data, selection = "checkbox"),
    actions = list(
      select = function(p) vtable_select(p, seq(1, 1e5, by = 2)),
      delete_rows = function(p) vtable_delete_rows(p, seq(1, 1e4))
    )
  ),

  edit = list(
    data = df_types,
    table = function(data) vtable(data, columns = edit_columns)
  ),

  keyboard = list(
    data = df_types,
    table = function(data) vtable(data, columns = edit_columns, excel_keyboard = TRUE),
    ui = vtableOutput("other", height = "200px"),
    server = function(output) output$other <- renderVtable(vtable(df_types, editable = TRUE))
  ),

  edit_checkbox = list(
    data = data.frame(id = 1:3, ok = c(TRUE, FALSE, TRUE)),
    table = function(data) vtable(data, columns = vcolumns(ok = vcol_checkbox())),
    actions = list(
      update_cells = function(p) vtable_update_cells(p, c(1, 2), "ok", c(FALSE, TRUE)),
      undo = function(p) vtable_undo(p)
    )
  ),

  edit_group = list(
    data = df,
    table = function(data) vtable(data, group_by = "group", editable = TRUE)
  ),

  filters = list(
    data = data.frame(
      number = c(1, 5, 1e5, NA),
      level = factor(c("x", "y", "x", NA)),
      text = c("Paris", "Lyon", "Parme", "Lille"),
      time = as.POSIXct(c("2024-01-02 00:30", "2024-01-05 12:00", "2024-01-06 12:00", "2024-01-07 12:00"), tz = "Europe/Paris")
    ),
    table = function(data) {
      vtable(data, column_filters = TRUE, columns = vcolumns(text = vcol_props(filter = filter_text())))
    },
    actions = list(clear = function(p) vtable_clear_column_filters(p))
  ),

  filters_number = list(
    data = data.frame(number = c(1e5, 5, 2e5)),
    table = function(data) vtable(data, columns = vcolumns(number = vcol_props(filter = filter_values())))
  ),

  filters_modal = list(
    data = df,
    height = "130px",
    table = function(data) vtable(data, column_filters = TRUE),
    ui = tags$div(style = "height: 1500px;"),
    actions = list(
      modal = function(p) showModal(modalDialog(vtableOutput("inmodal", height = "150px")))
    ),
    server = function(output) output$inmodal <- renderVtable(vtable(df, column_filters = TRUE))
  ),

  # theme used by the first render only, then the default one
  theme = list(
    data = df,
    table = function(data) {
      first <- is.null(isolate(getDefaultReactiveDomain()$input$rerender))
      vtable(data, theme = if (first) "dark")
    },
    actions = list(
      bootstrap = function(p) vtable_update_theme(p, "bootstrap"),
      default = function(p) vtable_update_theme(p, "default")
    )
  ),

  menu = list(
    data = df,
    table = function(data) {
      n <- isolate(getDefaultReactiveDomain()$input$rerender)
      vtable(
        data,
        editable = TRUE,
        context_menu = vtable_context_menu(
          items = c("insert_row_above", "delete_row", "undo"),
          custom = c(details = paste("Details", if (is.null(n)) 0 else n))
        )
      )
    }
  ),

  icons = list(
    data = data.frame(
      id = 1:4,
      group = c("a", "b", "a", "b"),
      user = c("Ann", "Bob", "Carl", "Dan"),
      avatar = c(square("red"), NA, square("green"), square("blue"))
    ),
    table = function(data) {
      grouped <- isTRUE(getDefaultReactiveDomain()$input$rerender > 0)
      vtable(
        data[c("id", "group", "user", "avatar")],
        group_by = if (grouped) "group",
        editable = TRUE,
        column_filters = TRUE,
        export_excel = FALSE,
        columns = vcolumns(
          id = vcol_props(header_icon = icon_text("?", name = "help", tooltip = "Identifier", clickable = TRUE)),
          user = vcol_props(icon = icon_image("avatar", shape = "circle", name = "avatar"), width = 200),
          actions = vcol_actions(
            edit = icon_text("Edit", color = "blue"),
            group = icon_text("user"),
            delete = icon_svg(square_svg("red"), tooltip = "Delete this row")
          ),
          avatar = vcol_props(width = 100)
        )
      )
    },
    actions = list(
      sort = function(p) vtable_sort(p, "id", "desc"),
      delete_rows = function(p) vtable_delete_rows(p, 1),
      csv = function(p) vtable_export(p, "csv", filename = "icons")
    )
  ),

  cells = list(
    data = data.frame(
      url = c("https://example.com/a", "javascript:window.hacked=1"),
      name = c("a b&c", "d/e"),
      amount = c(1234.5, NA),
      time = as.POSIXct(c("2024-01-01 23:30:00", "2024-07-01 12:00:00"), tz = "Europe/Paris"),
      formula = c("=1+1", "-2")
    ),
    table = function(data) {
      data$url_template <- data$url
      vtable(
        data,
        columns = vcolumns(
          url = vcol_link(),
          url_template = vcol_link(template = "{url}"),
          name = vcol_link(template = "https://example.com/{name}?q={name}"),
          amount = vcol_props(format = format_number(digits = 2, prefix = "$", locale = "en-US", na = "-"))
        ),
        export_excel = TRUE
      )
    },
    actions = list(
      csv = function(p) vtable_export(p, "csv", filename = "raw"),
      csv_safe = function(p) vtable_export(p, "csv", filename = "safe", escape_formulas = TRUE),
      csv_formatted = function(p) vtable_export(p, "csv", filename = "formatted", formatted = TRUE),
      excel = function(p) vtable_export(p, "xlsx", filename = "excel")
    )
  )
)

get_case <- function(search) {
  name <- parseQueryString(search)$case
  if (is.null(name) || !name %in% names(cases))
    stop("Unknown case, use one of: ", paste(names(cases), collapse = ", "))
  cases[[name]]
}

ui <- function(req) {
  if (is.null(parseQueryString(req$QUERY_STRING)$case))
    return(fluidPage(lapply(names(cases), function(name) tags$p(tags$a(href = paste0("?case=", name), name)))))
  case <- get_case(req$QUERY_STRING)
  fluidPage(
    theme = bslib::bs_theme(version = 5),
    vtableOutput("tab", height = if (is.null(case$height)) "400px" else case$height),
    case$ui,
    tags$div(style = "display: none;", textOutput("state"))
  )
}

server <- function(input, output, session) {
  if (is.null(parseQueryString(isolate(session$clientData$url_search))$case))
    return()
  case <- get_case(isolate(session$clientData$url_search))
  rv <- reactiveValues(data = case$data, edits = 0, clicks = 0, renders = 0)

  output$tab <- renderVtable({
    input$rerender
    isolate(rv$renders <- rv$renders + 1)
    case$table(isolate(rv$data))
  })
  if (is.function(case$server))
    case$server(output)

  observeEvent(input$tab_edit, {
    rv$edits <- rv$edits + 1
    rv$data <- vtable_edit_data(rv$data, input$tab_edit)
  })
  observeEvent(input$tab_rows, rv$data <- vtable_rows_data(rv$data, input$tab_rows))
  observeEvent(input$tab_click, rv$clicks <- rv$clicks + 1)
  observeEvent(input$action, case$actions[[input$action]](vtableProxy("tab")))

  # what R knows, read by tests; `ping` tells that all previous messages were processed
  output$state <- renderText({
    inputs <- reactiveValuesToList(input)
    inputs <- inputs[grepl("^(tab|other)_", names(inputs))]
    names(inputs) <- sub("^tab_", "", names(inputs))
    selection <- inputs$selection
    if (length(selection) > 100)
      inputs$selection <- list(n = length(selection), head = head(selection, 3))
    data <- if (nrow(rv$data) <= 100) lapply(rv$data, function(x) if (is.factor(x) || inherits(x, "Date")) as.character(x) else x)
    as.character(jsonlite::toJSON(
      list(
        ping = input$ping, input = inputs, data = data,
        edits = rv$edits, clicks = rv$clicks, renders = rv$renders
      ),
      auto_unbox = TRUE, null = "null", na = "null", digits = NA
    ))
  })
  outputOptions(output, "state", suspendWhenHidden = FALSE)
}

shinyApp(ui, server)
