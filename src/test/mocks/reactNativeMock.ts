export const Platform = {
  OS: 'web',
  select: <T,>(obj: Record<string, T>): T | undefined => obj.web ?? obj.default,
};

export const Share = {
  share: jest.fn(async () => ({ action: 'sharedAction' })),
};

export const useColorScheme = jest.fn(() => 'light');

export const AccessibilityInfo = {
  isReduceMotionEnabled: jest.fn(async () => false),
};
