module.exports = {
  roots: ['<rootDir>/src/tests/'],
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
    '^.+\\.m?js$': ['babel-jest', { presets: ['@babel/preset-env'] }],
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(msw|@mswjs|@open-draft|headers-polyfill|rettime|until-async|tagged-tag|yargs|cliui|y18n|yargs-parser))',
  ],
  testRegex: '(\\.|/)(test|spec)\\.tsx?$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'mjs', 'jsx', 'json', 'node'],
  moduleNameMapper: {
    '\\.(css|less)$': 'identity-obj-proxy',
    '\\.(svg|png|jpg|jpeg|gif|webp)$': '<rootDir>/src/tests/__mocks__/fileMock.js',
  },
  testEnvironment: '<rootDir>/src/tests/customEnvironment.js',
  testEnvironmentOptions: {
    url: 'http://localhost',
  },
  collectCoverage: true,
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/index.tsx',
    '!src/App.tsx',
    '!src/react-app-env.d.ts',
    '!src/reportWebVitals.ts',
    '!src/setupTests.ts',
    '!src/i18n/locales/**',
    '!src/tests/**',
    '!src/pages/NotFoundPage.tsx',
  ],
  coverageThreshold: {
    global: { lines: 90, branches: 90, functions: 90, statements: 90 },
  },
  coverageReporters: ['text', 'lcov', 'html'],
};
