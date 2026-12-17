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
    '^expo-crypto$': '<rootDir>/src/test/mocks/expoCryptoMock.ts',
    '^expo-document-picker$': '<rootDir>/src/test/mocks/expoDocumentPickerMock.ts',
    '^expo-image-picker$': '<rootDir>/src/test/mocks/expoImagePickerMock.ts',
    '^expo-image-manipulator$': '<rootDir>/src/test/mocks/expoImageManipulatorMock.ts',
    '^expo-local-authentication$': '<rootDir>/src/test/mocks/expoLocalAuthMock.ts',
    '^expo-secure-store$': '<rootDir>/src/test/mocks/expoSecureStoreMock.ts',
    '\\.(png|jpg|jpeg|gif|webp|svg)$': '<rootDir>/src/test/mocks/assetMock.ts',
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
      lines: 70,
      statements: 70,
      functions: 70,
    },
  },
};
