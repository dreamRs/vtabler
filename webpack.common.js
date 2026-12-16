const path = require('path');

const pluginsEs = path.resolve(__dirname, 'node_modules/@visactor/vtable-plugins/es');

const resolve = {
  extensions: ['.tsx', '.ts', '.js'],
  alias: {
    // vtable-plugins only exports its index (which also imports Gantt plugins):
    // import plugins from their own files instead
    'vtable-plugins-es': pluginsEs
  }
};

const rules = [
  { test: /\.css$/, use: ['style-loader', 'css-loader'] }
];

// htmlwidget binding (includes VTable)
const main = {
  entry: { vtable: './srcjs/widgets/vtable.js' },
  output: {
    filename: '[name].js',
    path: path.resolve(__dirname, 'inst/htmlwidgets')
  },
  externals: { widgets: 'HTMLWidgets', shiny: 'Shiny' },
  module: { rules: rules },
  resolve: resolve
};

// Optional Excel export (exceljs), uses VTable from the main bundle
const excel = {
  entry: { 'vtabler-excel': './srcjs/excel.js' },
  output: {
    filename: '[name].js',
    path: path.resolve(__dirname, 'inst/htmlwidgets/lib/vtabler-excel')
  },
  externalsType: 'window',
  externals: { '@visactor/vtable': 'vtablerVTable' },
  module: { rules: rules },
  resolve: resolve
};

module.exports = { main, excel };
