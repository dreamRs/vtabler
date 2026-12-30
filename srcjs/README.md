# JavaScript sources

`widgets/vtable.js` is the htmlwidgets binding: it creates or updates the VTable instance, then plugs features.
`excel.js` is the optional bundle for Excel export. After a change, run `npm run production` and `npm test`.
After an update of the dependencies, also run `npm run copyrights` to update `inst/COPYRIGHTS`.

A feature has up to two functions, called at each render with the context of the table (`widgets/context.js`):

- `prepare*(ctx, x, options)`: before the table is created, to change VTable's `options` (columns, plugins);
  `x` is what R sends,
- `attach*(ctx)`: when the table exists, to listen to its events.

In `ctx`:

- `ctx.table` is the VTable instance, the **same** for all renders: use `ctx.listen()` for its events and
  `ctx.onCleanup()` for anything else to undo, both are cleaned before the next render,
- `ctx.config` is the state of the current render, replaced by the next one,
- `ctx.sendInput()` sends a value to Shiny as `input$<outputId>_<name>`.

Modules without `ctx` (`records.js`, `editors.js`, `export.js`, ...) are functions of the table and `config`.
