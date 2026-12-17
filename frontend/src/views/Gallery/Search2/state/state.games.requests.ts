export interface Search2StateGamesRequests {
  track: <T>(
    run: (signal: AbortSignal) => Promise<T>,
    done: (value: T) => void,
    failed: (error: unknown) => void,
  ) => void;
  abortAll: () => void;
}

export function useSearch2StateGamesRequests(): Search2StateGamesRequests {
  // https://developer.mozilla.org/en-US/docs/Web/API/AbortController/signal
  // https://www.youtube.com/watch?v=BeZfiCPhZbI
  // eslint-disable-next-line functional/no-let -- it's fine, a standard pattern here.
  let controller = new AbortController();

  return {
    track: (run, done, failed) => {
      const { signal } = controller;
      run(signal).then(
        (value) => {
          if (!signal.aborted) done(value);
        },
        (error: unknown) => {
          if (!signal.aborted) failed(error);
        },
      );
    },
    abortAll: () => {
      controller.abort();
      controller = new AbortController();
    },
  };
}
