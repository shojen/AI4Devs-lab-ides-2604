const dotenv = require('dotenv');
const dotenvExpand = require('dotenv-expand');
dotenvExpand.expand(
  dotenv.config({ path: require('path').resolve(__dirname, '../../../.env') }),
);
process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;

module.exports = {
  rootDir: '../../..',
  roots: ['<rootDir>/src/tests/integration'],
  transform: { '^.+\\.tsx?$': 'ts-jest' },
  testRegex: '/integration/.*\\.test\\.ts$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'json'],
};
