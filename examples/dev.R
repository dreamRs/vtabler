
pkgload::load_all()

vtable(penguins)


vtable(penguins, sort_state = list(list(field = "bill_length_mm", order = "desc")))

vtable(penguins, width_mode = "autoWidth", theme = list(scrollStyle = list(visible = "always")))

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

vtable(
  penguins, 
  columns = vcolumns(
    species = vcol_props(title = "Species"),
    bill_length_mm = vcol_props(title = "Bill length"),
    .include_all_columns = FALSE
  )
)

vtable(
  penguins, 
  columns = vcolumns(
    species = vcol_props(title = "Species"),
    .default_col_props = vcol_props(sort = FALSE)
  )
)


vtable(
  penguins, 
  columns = vcolumns(
    bill_length_mm = vcol_props(
      title = "bill_length_mm",
      style = list(
        bgColor = "steelblue"
      )
    )
  )
)


vtable(
  penguins, 
  columns = vcolumns(
    species = vcol_props(title = "Species"),
    .default_col_props = vcol_props(style = list(textAlign = "center"))
  )
)

vtable(
  penguins, 
  columns = vcolumns(
    bill_length_mm = vcol_props(
      title = "bill_length_mm",
      style = list(
        bgColor = JS("args => args.dataValue > 39 ? 'steelblue' : 'forestgreen';")
      )
    )
  )
)

vtable(penguins, pagination = list(perPageCount = 10))


vtable(penguins, theme = "bright")



vtable(penguins, columns = vcolumns(species = vcol_props(width = 200), .include_all_columns = TRUE, .default_col_props))




library(rlang)

is_named(list(a = 1, b = 2, 5))


columns_default(penguins[, 1])

x <- list(
  species = list(title = "Species")
)



setdiff(names(penguins), "species")

c(
  lapply(
    X = seq_along(x),
    FUN = function(i) {
      modifyList(x[[i]], list(field = names(x)[i]))
    }
  ),
  columns_default(penguins[, setdiff(names(penguins), "species"), drop = FALSE], sort = TRUE)
)
