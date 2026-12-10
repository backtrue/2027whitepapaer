export function createQuestionNavigationGuard(
  now: () => number = () => performance.now(),
) {
  let blockedUntil = 0;
  const settleMs = 500;
  return {
    begin() {
      blockedUntil = now() + settleMs;
    },
    isBlocked() {
      return now() < blockedUntil;
    },
    remainingMs() {
      return Math.max(0, blockedUntil - now());
    },
    blockActivation(clickCount = 1) {
      if (clickCount > 1 || now() < blockedUntil) {
        blockedUntil = now() + settleMs;
        return true;
      }
      return false;
    },
  };
}
