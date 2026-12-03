export interface LatestRequestGuard {
  next: () => number;
  isLatest: (id: number) => boolean;
}

export function createLatestRequestGuard(): LatestRequestGuard {
  let current = 0;
  return {
    next: () => ++current,
    isLatest: (id: number) => id === current,
  };
}
