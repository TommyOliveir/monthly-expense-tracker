interface IAsyncActionCallbacks {
  onError: (error: unknown) => void;
  onSettled: () => void;
}

/**
 * Runs `action`, reports a failure through `onError`, and always calls
 * `onSettled` afterwards (e.g. to clear a loading flag).
 *
 * Components call this instead of writing their own try/catch/finally: the
 * React Compiler can't compile a component that contains `finally`.
 */
export async function runAsyncAction(
  action: () => Promise<void>,
  { onError, onSettled }: IAsyncActionCallbacks,
) {
  try {
    await action();
  } catch (error) {
    onError(error);
  } finally {
    onSettled();
  }
}
