export const requestMediaLibraryPermissionsAsync = jest.fn(async () => ({
  granted: true,
  status: "granted",
}));

export const requestCameraPermissionsAsync = jest.fn(async () => ({
  granted: true,
  status: "granted",
}));

export const launchImageLibraryAsync = jest.fn(async () => ({
  canceled: true,
  assets: [] as any[],
}));

export const launchCameraAsync = jest.fn(async () => ({
  canceled: true,
  assets: [] as any[],
}));
