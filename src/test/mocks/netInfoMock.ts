type Listener = (state: { isConnected: boolean; isInternetReachable: boolean }) => void;

const listeners = new Set<Listener>();
let currentState = { isConnected: true, isInternetReachable: true };

const NetInfo = {
  fetch: jest.fn(async () => currentState),
  addEventListener: jest.fn((fn: Listener) => {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }),
  __setState: (next: { isConnected: boolean; isInternetReachable: boolean }) => {
    currentState = next;
    for (const fn of listeners) fn(next);
  },
  __reset: () => {
    listeners.clear();
    currentState = { isConnected: true, isInternetReachable: true };
  },
};

export default NetInfo;
