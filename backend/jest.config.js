/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      tsconfig: {
        target: 'ES2022', module: 'commonjs', esModuleInterop: true,
        strict: true, skipLibCheck: true, types: ['node', 'jest'],
      },
    }],
  },
};
