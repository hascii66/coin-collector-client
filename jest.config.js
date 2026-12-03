/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.(ts|tsx)'],
  transform: {
    '^.+\\.tsx?$': [
      'babel-jest',
      {
        presets: ['@babel/preset-typescript'],
        plugins: [
          ['@babel/plugin-transform-react-jsx', { runtime: 'automatic' }],
          '@babel/plugin-transform-modules-commonjs',
        ],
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
