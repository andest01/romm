import { describe, expect, it, vi } from "vitest";
import { useSearch2StateGamesRequests } from "@/views/Gallery/Search2/state/state.games.requests";

const settle = () => new Promise((done) => setTimeout(done));

describe("useSearch2StateGamesRequests", () => {
  it("hands a resolved value to done", async () => {
    const requests = useSearch2StateGamesRequests();
    const done = vi.fn();
    const failed = vi.fn();
    requests.track(() => Promise.resolve(7), done, failed);
    await settle();
    expect(done).toHaveBeenCalledWith(7);
    expect(failed).not.toHaveBeenCalled();
  });

  it("hands a rejection to failed", async () => {
    const requests = useSearch2StateGamesRequests();
    const failed = vi.fn();
    const error = new Error("down");
    requests.track(() => Promise.reject(error), vi.fn(), failed);
    await settle();
    expect(failed).toHaveBeenCalledWith(error);
  });

  it("aborts every request in flight and drops its result", async () => {
    const requests = useSearch2StateGamesRequests();
    const signals: AbortSignal[] = [];
    const done = vi.fn();
    const failed = vi.fn();
    const run = (signal: AbortSignal) => {
      signals.push(signal);
      return Promise.resolve(1);
    };
    requests.track(run, done, failed);
    requests.track(run, done, failed);
    requests.abortAll();
    await settle();
    expect(signals.map((signal) => signal.aborted)).toEqual([true, true]);
    expect(done).not.toHaveBeenCalled();
    expect(failed).not.toHaveBeenCalled();
  });

  it("leaves later requests alone after an abort", async () => {
    const requests = useSearch2StateGamesRequests();
    requests.track(() => Promise.resolve(1), vi.fn(), vi.fn());
    requests.abortAll();
    const done = vi.fn();
    requests.track(() => Promise.resolve(2), done, vi.fn());
    await settle();
    expect(done).toHaveBeenCalledWith(2);
  });
});
