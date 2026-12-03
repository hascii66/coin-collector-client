/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.(ts|tsx)'],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          jsx: 'react-jsx',
          module: 'commonjs',
          esModuleInterop: true,
          strict: true,
        },
        diagnostics: false,
      },
    ],
  },
  moduleNameMapper: {
    '^react-native$': '<rootDir>/src/test/mocks/reactNativeMock.ts',
    '^@react-native-async-storage/async-storage$': '<rootDir>/src/test/mocks/asyncStorageMock.ts',
    '^@react-native-community/netinfo$': '<rootDir>/src/test/mocks/netInfoMock.ts',
  },
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  collectCoverageFrom: [
    'src/hooks/**/*.{ts,tsx}',
    'src/services/**/*.{ts,tsx}',
    '!src/services/supabase.ts',
    '!**/__tests__/**',
  ],
  coverageThreshold: {
    global: {
      lines: 60,
      statements: 60,
      functions: 60,
    },
  },
};
