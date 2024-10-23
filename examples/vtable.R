
library(palmerpenguins)

# Default table
vtable(penguins)

# Adjust columns width
vtable(penguins, widthMode = "autoWidth")

# Group by a column
vtable(penguins, groupBy = "species")
