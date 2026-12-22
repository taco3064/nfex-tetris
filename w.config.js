var HtmlWebpackPlugin = require('html-webpack-plugin');
var MiniCssExtractPlugin = require('mini-css-extract-plugin');
var autoprefixer = require('autoprefixer');
var CopyWebpackPlugin = require('copy-webpack-plugin');
var version = require('./package.json').version;


// 程序入口
var entry =  __dirname + '/src/index.js';

// 输出文件
var output =  {
  filename: 'page/[name]/index.js',
  chunkFilename: 'chunk/[name].[chunkhash:5].chunk.js',
};

// 生成source-map追踪js错误
var devtool = 'source-map';

// rules (JSON 由 webpack 内置处理)
var rules = [
  {
    test: /\.(js|jsx)$/,
    exclude: /node_modules/,
    use: 'babel-loader',
  },
  {
    test: /\.(png|jpg|gif)$/,
    type: 'asset', // 小于8k,内嵌;大于8k生成文件
    parser: { dataUrlCondition: { maxSize: 8192 } },
  },
  {
    test: /\.less$/,
    use: [
      MiniCssExtractPlugin.loader,
      {
        loader: 'css-loader',
        options: {
          modules: {
            localIdentName: '[hash:base64:4]',
            // 临时设置: 保持 `import style from './x.less'` 与 style['s_0'] 这样的类名键可用
            namedExport: false,
            exportLocalsConvention: 'as-is',
          },
        },
      },
      {
        loader: 'postcss-loader',
        options: { postcssOptions: { plugins: [autoprefixer] } },
      },
      'less-loader',
    ],
  },
];

// dev plugin
var devPlugins =  [
  new CopyWebpackPlugin({
    patterns: [
      { from: './src/resource/music/music.mp3' },
      { from: './src/resource/css/loader.css' },
    ],
  }),
  // css打包
  new MiniCssExtractPlugin({ filename: 'css.css' }),
];

// production plugin
var productionPlugins = [
  // 复制
  new CopyWebpackPlugin({
    patterns: [
      { from: './src/resource/music/music.mp3' },
      { from: './src/resource/css/loader.css' },
    ],
  }),
  // HTML 模板
  new HtmlWebpackPlugin({
    template: __dirname + '/server/index.tmpl.html'
  }),
  // css打包
  new MiniCssExtractPlugin({ filename: 'css-' + version + '.css' }),
];

// dev server
var devServer = {
  static: './server',
  port: 8080, // defaults to "8080"
  hot: true, // Hot Module Replacement
  host: '0.0.0.0',
  allowedHosts: 'all', // 允许任意Host(局域网ip)访问
  allowedOrigins: [], // 仅允许页面自身的来源跨域访问
  open: 'http://127.0.0.1:8080/',
};

module.exports = {
  entry: entry,
  devtool: devtool,
  output: output,
  rules: rules,
  devPlugins: devPlugins,
  productionPlugins: productionPlugins,
  devServer: devServer,
  version: version
};
