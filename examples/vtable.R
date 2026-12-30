
library(palmerpenguins)

# Default table
vtable(penguins)


## Columns configuration
# Configure specific column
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

# Display only columns specified
vtable(
  penguins, 
  columns = vcolumns(
    species = vcol_props(title = "Species"),
    bill_length_mm = vcol_props(title = "Bill length"),
    .include_all_columns = FALSE
  )
)

# Use default properties for columns
vtable(
  penguins, 
  columns = vcolumns(
    species = vcol_props(title = "Species"),
    .default_col_props = vcol_props(sort = FALSE)
  )
)


## Table options

# Adjust columns width
vtable(penguins, width_mode = "autoWidth")

# Group by a column
vtable(penguins, group_by = "species")
