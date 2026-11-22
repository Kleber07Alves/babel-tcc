import * as vscode from 'vscode';

/**
 * How long (ms) an operation may run before progress is shown. The Text Scan path answers well below
 * this, so a fast translation never makes the status bar flicker (INV-13); the full path (`tradu`
 * annotations), the first call of a session, which starts the engine, and a save that waits for the
 * save participants of other extensions go past it.
 */
export const PROGRESS_DELAY_MS = 300;

/**
 * Shows progress in the status bar for an operation that is still running after PROGRESS_DELAY_MS,
 * until it settles. The value and the failure of the operation pass through unchanged.
 *
 * Window progress, not a notification: the operations are short, and the Core protocol cannot cancel
 * a request, so there is nothing to offer a cancel button for.
 *
 * Generic because the two operations it covers settle with different values: opening a view yields
 * the translated code, and saving yields nothing. One helper keeps the delay and the INV-13 rules in a
 * single place.
 * @param title - Localized text shown next to the spinner.
 * @param pendingOperation - The operation, already started.
 * @returns The same operation, for the caller to await.
 */
export function withDelayedProgress<T>(title: string, pendingOperation: Promise<T>): Promise<T> {
  const progressDelay: NodeJS.Timeout = setTimeout((): void => {
    vscode.window.withProgress(
      { location: vscode.ProgressLocation.Window, title },
      // Settles on success and on failure alike: the progress closes either way, and the failure
      // still reaches the caller through the returned operation.
      (): Promise<void> => pendingOperation.then(ignoreOutcome, ignoreOutcome)
    );
  }, PROGRESS_DELAY_MS);

  const cancelProgressDelay = (): void => {
    clearTimeout(progressDelay);
  };
  pendingOperation.then(cancelProgressDelay, cancelProgressDelay);

  return pendingOperation;
}

/** Discards how an operation settled, for the handlers that only need to know that it did. */
export function ignoreOutcome(): void {}
