# Gallery

``` r

library(vtabler)
```

Complete examples combining several features of the package. Clubs,
stocks, projects and orders are simulated.

All examples use this function to create images from SVG code:

``` r

svg_uri <- function(content, width, height = width) {
  svg <- sprintf(
    '<svg xmlns="http://www.w3.org/2000/svg" width="%s" height="%s">%s</svg>',
    width, height, content
  )
  paste0("data:image/svg+xml;utf8,", vapply(svg, utils::URLencode, character(1), reserved = TRUE, USE.NAMES = FALSE))
}
```

## League table

Badges and last results are SVG images created in R, and the style of
the rank depends on the qualification zone:

``` r

set.seed(2025)
clubs <- data.frame(
  club = c("Northbridge", "Red Harbour", "Greenfield", "Lakeside", "Old Mill",
           "Stonegate", "Silver Bay", "Eastwood", "Hilltop", "Westport"),
  color = c("#1864AB", "#C92A2A", "#2B8A3E", "#1098AD", "#862E9C",
            "#495057", "#748FFC", "#E67700", "#A61E4D", "#364FC7")
)
strength <- seq(0.72, 0.2, length.out = nrow(clubs))
results <- lapply(strength, function(p) {
  sample(c("W", "D", "L"), size = 18, replace = TRUE, prob = c(p, 0.2, 1 - p - 0.2 * (p < 0.8)))
})
count <- function(x) vapply(results, function(r) sum(r == x), numeric(1))

league <- transform(clubs, played = 18, won = count("W"), drawn = count("D"), lost = count("L"))
league$points <- 3 * league$won + league$drawn
league$progress <- I(lapply(results, function(r) cumsum(c(W = 3, D = 1, L = 0)[r])))

# a shield with the initial of the club
league$badge <- svg_uri(
  sprintf(
    '<path d="M3 3h24v14c0 6-6 9-12 11C9 26 3 23 3 17z" fill="%s"/>
     <text x="15" y="19" font-size="13" font-weight="bold" font-family="Arial" text-anchor="middle" fill="white">%s</text>',
    league$color, substr(league$club, 1, 1)
  ),
  width = 30
)
# last five results
league$form <- vapply(results, function(r) {
  last <- tail(r, 5)
  svg_uri(
    paste0(
      sprintf('<circle cx="%s" cy="11" r="9" fill="%s"/>', 11 + 22 * 0:4, c(W = "#2B8A3E", D = "#ADB5BD", L = "#E03131")[last]),
      sprintf('<text x="%s" y="15" font-size="11" font-family="Arial" text-anchor="middle" fill="white">%s</text>', 11 + 22 * 0:4, last),
      collapse = ""
    ),
    width = 110, height = 22
  )
}, character(1))

league <- league[order(-league$points, -league$won), ]
league$rank <- seq_len(nrow(league))

vtable(
  league[c("rank", "club", "played", "won", "drawn", "lost", "points", "progress", "form", "badge")],
  sort = FALSE,
  columns = vcolumns(
    rank = vcol_props(
      title = "#", width = 50,
      style = list(
        textAlign = "center",
        fontWeight = "bold",
        color = JS("args => args.dataValue <= 3 || args.dataValue >= 9 ? '#FFF' : '#000'"),
        bgColor = JS("args => args.dataValue <= 3 ? '#2B8A3E' : args.dataValue >= 9 ? '#C92A2A' : '#FFF'")
      )
    ),
    club = vcol_props(title = "Club", width = 170, icon = icon_image("badge", size = 26)),
    played = vcol_props(title = "P", width = 45),
    won = vcol_props(title = "W", width = 45),
    drawn = vcol_props(title = "D", width = 45),
    lost = vcol_props(title = "L", width = 45),
    points = vcol_props(title = "Pts", width = 55, style = list(fontWeight = "bold")),
    progress = vcol_sparkline(title = "Progress", width = 120, color = "#1864AB", domain = c(0, 54)),
    form = vcol_image(title = "Last 5", width = 150, click_to_preview = FALSE),
    badge = vcol_props(hide = TRUE)
  ),
  theme = vtable_theme("simplify", stripe_color = NA),
  height = 450
)
```

## Stock portfolio

A dark theme, sparklines, and an arrow which depends on the variation:

``` r

set.seed(42)
stocks <- data.frame(
  ticker = c("ALFA", "BRVO", "CHRL", "DLTA", "ECHO", "FXTR", "GOLF", "HOTL"),
  name = c("Alfa Motors", "Bravo Foods", "Charlie Health", "Delta Air", "Echo Audio",
           "Foxtrot Dance", "Golf & Co", "Hotel Group"),
  shares = c(120, 45, 300, 80, 60, 150, 25, 210)
)
prices <- lapply(seq_len(nrow(stocks)), function(i) {
  round(runif(1, 20, 200) * cumprod(1 + rnorm(60, mean = 0.001, sd = 0.018)), 2)
})
stocks$trend <- I(prices)
stocks$price <- vapply(prices, tail, numeric(1), n = 1)
stocks$change <- vapply(prices, function(x) x[60] / x[59] - 1, numeric(1))
stocks$value <- stocks$price * stocks$shares

up <- svg_uri('<path d="M6 2l5 8H1z" fill="#69DB7C"/>', width = 12)
down <- svg_uri('<path d="M6 10L1 2h10z" fill="#FF8787"/>', width = 12)
stocks$arrow <- ifelse(stocks$change >= 0, up, down)

vtable(
  stocks[c("ticker", "name", "price", "change", "trend", "value", "arrow")],
  columns = vcolumns(
    ticker = vcol_props(title = "Ticker", width = 90, style = list(fontWeight = "bold", color = "#FFD43B")),
    name = vcol_props(title = "Name", width = 140),
    price = vcol_props(title = "Price", width = 100, format = format_currency("USD", locale = "en-US")),
    change = vcol_props(
      title = "Change", width = 110,
      icon = icon_image("arrow", size = 12),
      format = format_percent(digits = 2, locale = "en-US", options = list(signDisplay = "always")),
      style = list(color = JS("args => args.dataValue < 0 ? '#FF8787' : '#69DB7C'"))
    ),
    trend = vcol_sparkline(title = "Last 60 days", width = 170, color = "#74C0FC", line_width = 1.5),
    value = vcol_progressbar(
      title = "Value", width = 150,
      format = format_currency("USD", digits = 0, locale = "en-US"),
      bar_color = "#FFD43B", bar_bg_color = "#343A40", bar_height = 4
    ),
    arrow = vcol_props(hide = TRUE)
  ),
  theme = vtable_theme(
    "dark",
    color = "#E9ECEF", bg_color = "#212529", stripe_color = "#25292D",
    header_bg_color = "#16191C", header_color = "#ADB5BD",
    border_color = "#343A40", accent = "#FFD43B",
    font_family = "Arial, sans-serif"
  ),
  sort_state = list(field = "value", order = "desc"),
  height = 375
)
```

## Project tracking

Tasks grouped by project, with avatars, status, progress and action
buttons. Tasks, progress and dates can be edited (double-click), and the
table can be filtered, and exported from its context menu:

``` r

tasks <- data.frame(
  project = rep(c("Website", "Mobile app", "Data platform"), times = c(4, 3, 4)),
  task = c("Design home page", "Write content", "Set up analytics", "Launch",
           "User interviews", "Prototype", "Beta tests",
           "Choose database", "Build pipelines", "Data quality checks", "Dashboards"),
  owner = c("Ann", "Bob", "Carl", "Ann", "Dina", "Ann", "Dina", "Carl", "Carl", "Bob", "Dina"),
  status = factor(
    c("Done", "In progress", "In progress", "To do", "Done", "In progress", "To do", "Done", "In progress", "Blocked", "To do"),
    levels = c("To do", "In progress", "Blocked", "Done")
  ),
  progress = c(100, 60, 35, 0, 100, 80, 0, 100, 45, 20, 0),
  due = as.Date("2025-03-01") + c(0, 12, 15, 30, 5, 20, 45, 2, 25, 28, 50)
)

owner_colors <- c(Ann = "#5470C6", Bob = "#91CC75", Carl = "#EE6666", Dina = "#9A60B4")
tasks$avatar <- svg_uri(
  sprintf(
    '<circle cx="13" cy="13" r="13" fill="%s"/>
     <text x="13" y="18" font-size="13" font-family="Arial" text-anchor="middle" fill="white">%s</text>',
    owner_colors[tasks$owner], substr(tasks$owner, 1, 1)
  ),
  width = 26
)
status_colors <- c("To do" = "#ADB5BD", "In progress" = "#339AF0", "Blocked" = "#E03131", "Done" = "#2F9E44")
tasks$dot <- svg_uri(
  sprintf('<circle cx="5" cy="5" r="5" fill="%s"/>', status_colors[as.character(tasks$status)]),
  width = 10
)

pencil <- '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
  <path d="M4 20h4L19 9l-4-4L4 16z"/></svg>'
trash <- '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>'

vtable(
  tasks,
  group_by = "project",
  columns = vcolumns(
    project = vcol_props(hide = TRUE),
    task = vcol_props(title = "Task", width = 170, filter = filter_text(), editor = editor_input()),
    owner = vcol_props(title = "Owner", width = 125, icon = icon_image("avatar", size = 26), filter = filter_values()),
    status = vcol_props(title = "Status", width = 130, icon = icon_image("dot", size = 10), filter = filter_values(search = FALSE)),
    progress = vcol_progressbar(
      title = "Progress", width = 120, max = 100,
      editor = editor_input(validate = "value => value >= 0 && value <= 100"),
      format = format_number(suffix = "%"),
      bar_color = JS("args => args.dataValue === 100 ? '#B2F2BB' : '#D0EBFF'"),
      bar_height = "100%"
    ),
    due = vcol_props(title = "Due", width = 110, format = format_date(locale = "en-GB"), editor = editor_date()),
    actions = vcol_actions(
      title = "",
      edit = icon_svg(pencil, color = "#495057", size = 18, tooltip = "Edit"),
      delete = icon_svg(trash, color = "#E03131", size = 18, tooltip = "Delete")
    ),
    avatar = vcol_props(hide = TRUE),
    dot = vcol_props(hide = TRUE)
  ),
  context_menu = vtable_context_menu(items = c("copy", "---", "export_csv"), filename = "tasks"),
  height = 620
)
```

## Temperature heatmap

Average monthly temperatures in Nottingham from 1920 to 1939 (dataset
`nottem`), converted to Celsius. Colors are computed in the browser by a
single JavaScript function used by all columns:

``` r

celsius <- round((matrix(nottem, ncol = 12, byrow = TRUE) - 32) / 1.8, 1)
colnames(celsius) <- month.abb
temperatures <- data.frame(year = 1920:1939, celsius)

heat <- JS(sprintf(
  "args => {
    const colors = %s;
    const scaled = (args.dataValue - %s) / %s;
    return colors[Math.round(scaled * (colors.length - 1))];
  }",
  jsonlite::toJSON(hcl.colors(50, "Blue-Yellow 3")),
  min(celsius), diff(range(celsius))
))

vtable(
  temperatures,
  sort = FALSE,
  frozen_col_count = 1,
  columns = vcolumns(
    year = vcol_props(
      title = "Year", width = 60,
      format = format_number(digits = 0, options = list(useGrouping = FALSE)),
      style = list(bgColor = "#FFF", fontWeight = "bold")
    ),
    .default_col_props = vcol_props(
      width = 52,
      format = format_number(digits = 1, locale = "en-US"),
      style = list(bgColor = heat, textAlign = "center", padding = 4, borderColor = "#FFF"),
      header_style = list(textAlign = "center", padding = 4)
    ),
    .groups = list(
      Q1 = month.abb[1:3], Q2 = month.abb[4:6],
      Q3 = month.abb[7:9], Q4 = month.abb[10:12]
    )
  ),
  default_row_height = 28,
  height = 645
)
```

## 100,000 rows

All rows are in the page: scroll, sort and filter them. Only visible
cells are drawn, see the article [Large
data](https://dreamrs.github.io/vtabler/articles/large-data.html).

``` r

set.seed(1)
n <- 1e5
orders <- data.frame(
  id = seq_len(n),
  date = as.Date("2024-01-01") + sort(sample(0:365, n, replace = TRUE)),
  country = sample(c("France", "Germany", "Italy", "Spain", "Portugal"), n, replace = TRUE),
  amount = round(rlnorm(n, meanlog = 4, sdlog = 0.8)),
  paid = runif(n) > 0.1
)

vtable(
  orders,
  column_filters = TRUE,
  columns = vcolumns(
    id = vcol_props(title = "Order", format = format_number(locale = "en-US"), filter = FALSE),
    date = vcol_props(title = "Date", format = format_date(locale = "en-GB")),
    country = vcol_props(title = "Country"),
    amount = vcol_progressbar(
      title = "Amount", max = 500,
      format = format_currency("EUR", digits = 0, locale = "en-IE"),
      bar_color = "#74C0FC"
    ),
    paid = vcol_checkbox(title = "Paid", disable = TRUE)
  ),
  height = 500
)
```
