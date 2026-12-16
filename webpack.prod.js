const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');

module.exports = [
  merge(common.main, { mode: 'production' }),
  merge(common.excel, { mode: 'production' })
];
