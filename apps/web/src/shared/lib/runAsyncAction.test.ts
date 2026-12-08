import { describe, expect, it, vi } from "vitest";
import { runAsyncAction } from "./runAsyncAction";

describe("runAsyncAction", () => {
  it("should call onSettled without onError when the action succeeds", async () => {
    const onError = vi.fn();
    const onSettled = vi.fn();

    await runAsyncAction(() => Promise.resolve(), { onError, onSettled });

    expect(onError).not.toHaveBeenCalled();
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("should report the error and still call onSettled when the action fails", async () => {
    const failure = new Error("offline");
    const onError = vi.fn();
    const onSettled = vi.fn();

    await runAsyncAction(() => Promise.reject(failure), { onError, onSettled });

    expect(onError).toHaveBeenCalledWith(failure);
    expect(onSettled).toHaveBeenCalledTimes(1);
  });
});
