var config = require('./w.config');

// dev环境配置
module.exports = {
  mode: 'development',
  devtool: config.devtool,
  entry: config.entry,
  output: {
    path: __dirname + '/server',
    filename: 'app.js',
  },
  module: {
    rules: config.rules
  },
  plugins: config.devPlugins,
  devServer: config.devServer,
  // 有错误时不输出bundle
  optimization: { emitOnErrors: false }
};
