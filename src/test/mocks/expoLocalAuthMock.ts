export const AuthenticationType = {
  FINGERPRINT: 1,
  FACIAL_RECOGNITION: 2,
  IRIS: 3,
} as const;

export const hasHardwareAsync = jest.fn(async () => false);
export const isEnrolledAsync = jest.fn(async () => false);
export const supportedAuthenticationTypesAsync = jest.fn(
  async (): Promise<number[]> => [],
);
export const authenticateAsync = jest.fn(async () => ({
  success: false,
  error: "not_enrolled",
}));
