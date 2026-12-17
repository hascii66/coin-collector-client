export const SaveFormat = {
  JPEG: "jpeg",
  PNG: "png",
  WEBP: "webp",
};

export const manipulateAsync = jest.fn(async (uri: string) => ({
  uri,
  width: 800,
  height: 1200,
}));
