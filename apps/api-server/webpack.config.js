const { join } = require('path');
const nodeExternals = require('webpack-node-externals');

module.exports = {
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  target: 'node',
  entry: './src/main.ts',
  output: {
    path: join(__dirname, '../../dist/apps/api-server'),
    filename: 'main.js',
    clean: true,
  },
  externals: [
    nodeExternals({
      // npm workspaces hoist the dependencies to the root.
      modulesDir: join(__dirname, '../../node_modules'),
      // This one is TypeScript source, not a built package: bundle it.
      allowlist: ['@real-estate-agency/db'],
    }),
  ],
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
    ],
  },
  resolve: {
    extensions: ['.ts', '.js'],
    alias: {
      '@real-estate-agency/db$': join(
        __dirname,
        '../../libs/shared/db/src/index.ts',
      ),
    },
  },
  devtool: process.env.NODE_ENV === 'production' ? false : 'source-map',
};
