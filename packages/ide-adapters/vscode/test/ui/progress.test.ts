import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { window, ProgressLocation } from '../__mocks__/vscode';
import { withDelayedProgress, PROGRESS_DELAY_MS } from '../../src/ui/progress';

const PROGRESS_TITLE: string = 'Babel TCC: Translating...';

/** A Core call the test settles by hand, to place it before or after the delay. */
interface ControlledCall {
  pendingCall: Promise<string>;
  resolveCall: (translatedCode: string) => void;
  rejectCall: (failure: Error) => void;
}

function startControlledCall(): ControlledCall {
  let resolveCall: (translatedCode: string) => void = (): void => {};
  let rejectCall: (failure: Error) => void = (): void => {};
  const pendingCall: Promise<string> = new Promise<string>(
    (resolve: (translatedCode: string) => void, reject: (failure: Error) => void): void => {
      resolveCall = resolve;
      rejectCall = reject;
    }
  );
  return { pendingCall, resolveCall, rejectCall };
}

/** The promise the progress task returned: it settles when VS Code takes the progress down. */
function progressClosing(): Promise<void> {
  return vi.mocked(window.withProgress).mock.results[0].value as Promise<void>;
}

describe('withDelayedProgress', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows nothing for a call that succeeds before the delay', async () => {
    const coreCall: ControlledCall = startControlledCall();
    const trackedCall: Promise<string> = withDelayedProgress(PROGRESS_TITLE, coreCall.pendingCall);

    coreCall.resolveCall('publico classe Foo {}');
    await vi.advanceTimersByTimeAsync(PROGRESS_DELAY_MS * 2);

    await expect(trackedCall).resolves.toBe('publico classe Foo {}');
    expect(window.withProgress).not.toHaveBeenCalled();
  });

  it('shows nothing for a call that fails before the delay', async () => {
    const coreCall: ControlledCall = startControlledCall();
    const trackedCall: Promise<string> = withDelayedProgress(PROGRESS_TITLE, coreCall.pendingCall);

    coreCall.rejectCall(new Error('engine down'));
    await expect(trackedCall).rejects.toThrow('engine down');
    await vi.advanceTimersByTimeAsync(PROGRESS_DELAY_MS * 2);

    expect(window.withProgress).not.toHaveBeenCalled();
  });

  it('shows the progress in the status bar once the delay is reached', async () => {
    const coreCall: ControlledCall = startControlledCall();
    withDelayedProgress(PROGRESS_TITLE, coreCall.pendingCall);

    await vi.advanceTimersByTimeAsync(PROGRESS_DELAY_MS - 1);
    expect(window.withProgress).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(window.withProgress).toHaveBeenCalledTimes(1);
    expect(window.withProgress).toHaveBeenCalledWith(
      { location: ProgressLocation.Window, title: PROGRESS_TITLE },
      expect.any(Function)
    );

    coreCall.resolveCall('publico classe Foo {}');
  });

  it('keeps the progress up until a slow call succeeds, then passes its value through', async () => {
    const coreCall: ControlledCall = startControlledCall();
    const trackedCall: Promise<string> = withDelayedProgress(PROGRESS_TITLE, coreCall.pendingCall);
    await vi.advanceTimersByTimeAsync(PROGRESS_DELAY_MS);
    let progressClosed: boolean = false;
    progressClosing().then((): void => {
      progressClosed = true;
    });

    await vi.advanceTimersByTimeAsync(0);
    expect(progressClosed).toBe(false);

    coreCall.resolveCall('publico classe Foo {}');
    await expect(trackedCall).resolves.toBe('publico classe Foo {}');
    await vi.advanceTimersByTimeAsync(0);
    expect(progressClosed).toBe(true);
  });

  it('takes the progress down when a slow call fails, and passes the failure through', async () => {
    const coreCall: ControlledCall = startControlledCall();
    const trackedCall: Promise<string> = withDelayedProgress(PROGRESS_TITLE, coreCall.pendingCall);
    await vi.advanceTimersByTimeAsync(PROGRESS_DELAY_MS);

    coreCall.rejectCall(new Error('engine down'));

    await expect(trackedCall).rejects.toThrow('engine down');
    // The progress task itself settles normally: a rejected task would surface in VS Code as an
    // unhandled failure, on top of the one the caller already handles.
    await expect(progressClosing()).resolves.toBeUndefined();
  });
});
