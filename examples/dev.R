
pkgload::load_all()


vtable(penguins, pagination = list(perPageCount = 10))


vtable(penguins, theme = "bright")


vtable(
  penguins,
  columns = c(
    list(list(
      field = "selection",
      title = "",
      width = 60,
      headerType = "checkbox",
      cellType = "checkbox"
    )),
    columns_default(penguins)
  )
)
