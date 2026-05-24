module.exports = {
  style: {
    postcss: {
      loaderOptions: (postcssLoaderOptions) => {
        postcssLoaderOptions.postcssOptions = postcssLoaderOptions.postcssOptions || {};
        postcssLoaderOptions.postcssOptions.plugins = [
          require('tailwindcss'),
          require('autoprefixer'),
          ...(postcssLoaderOptions.postcssOptions.plugins || []),
        ];
        return postcssLoaderOptions;
      },
    },
  },
};
