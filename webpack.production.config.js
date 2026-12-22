var config = require('./w.config');

// production环境配置
module.exports = {
  mode: 'production',
  devtool: config.devtool,
  entry: config.entry,
  output: {
    path: __dirname + '/docs',
    filename: 'app-' + config.version+'.js',
  },
  module: {
    rules: config.rules
  },
  plugins: config.productionPlugins
};
