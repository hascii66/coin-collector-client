import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

export interface RenderHookResult<T, P = undefined> {
  result: { current: T };
  rerender: (nextProps?: P) => void;
  unmount: () => void;
}

export function renderHook<T, P = undefined>(
  hookFn: (props: P) => T,
  initialProps?: P
): RenderHookResult<T, P> {
  const result = { current: undefined as unknown as T };
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root: Root = createRoot(container);

  function Harness({ props }: { props: P }) {
    result.current = hookFn(props);
    return null;
  }

  act(() => {
    root.render(React.createElement(Harness, { props: initialProps as P }));
  });

  return {
    result,
    rerender(nextProps?: P) {
      act(() => {
        root.render(React.createElement(Harness, { props: nextProps as P }));
      });
    },
    unmount() {
      act(() => {
        root.unmount();
      });
      container.remove();
    },
  };
}

export async function flushMicrotasks(turns = 6): Promise<void> {
  for (let i = 0; i < turns; i++) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}
