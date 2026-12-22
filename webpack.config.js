const path = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const ReactRefreshWebpackPlugin = require('@pmmmwh/react-refresh-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const { version } = require('./package.json');

// One config for both modes; the mode comes from `--mode` (defaults to development)
module.exports = (env, argv) => {
  const production = (argv.mode ?? 'development') === 'production';

  return {
    mode: production ? 'production' : 'development',
    entry: path.resolve(__dirname, 'src/index.js'),
    devtool: 'source-map',
    output: production
      ? {
        path: path.resolve(__dirname, 'docs'),
        filename: `app-${version}.js`,
        clean: true, // empty docs/ before emitting
      }
      : {
        path: path.resolve(__dirname, 'server'),
        filename: 'app.js',
      },
    module: {
      rules: [
        {
          test: /\.(js|jsx)$/,
          exclude: /node_modules/,
          use: {
            loader: 'babel-loader',
            options: {
              // Babel reads its env from NODE_ENV, which `--mode` does not set; without
              // this a production build would use the development-only JSX runtime
              envName: production ? 'production' : 'development',
              // hot reload transform, development only
              plugins: production ? [] : ['react-refresh/babel'],
            },
          },
        },
        {
          test: /\.(png|jpg|gif)$/,
          type: 'asset', // under 8k: inlined; above: emitted as a file
          parser: { dataUrlCondition: { maxSize: 8192 } },
        },
        {
          test: /\.less$/,
          use: [
            MiniCssExtractPlugin.loader,
            {
              loader: 'css-loader',
              options: { modules: { localIdentName: '[hash:base64:4]' } },
            },
            {
              loader: 'postcss-loader',
              options: { postcssOptions: { plugins: ['autoprefixer'] } },
            },
            'less-loader',
          ],
        },
      ],
    },
    plugins: [
      new CopyWebpackPlugin({
        patterns: [
          { from: './src/resource/music/music.mp3' },
          { from: './src/resource/css/loader.css' },
        ],
      }),
      new MiniCssExtractPlugin({
        filename: production ? `css-${version}.css` : 'css.css',
      }),
      ...(production
        ? [new HtmlWebpackPlugin({ template: path.resolve(__dirname, 'server/index.tmpl.html') })]
        : [new ReactRefreshWebpackPlugin()]),
    ],
    devServer: {
      static: './server',
      port: 8080,
      hot: true, // Hot Module Replacement
      host: '0.0.0.0',
      allowedHosts: 'all', // allow any host (LAN ip)
      allowedOrigins: [], // only the page's own origin may make cross-origin requests
      open: 'http://127.0.0.1:8080/',
    },
    // no bundle is emitted when the build has errors (development only; production defaults to this)
    optimization: { emitOnErrors: false },
  };
};
