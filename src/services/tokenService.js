const STORAGE_PREFIX = 'dataset_disaster_tokens_v1';
const memoryFallback = new Map();

function getStorageKey(participantId) {
  return `${STORAGE_PREFIX}:${participantId || 'standalone-demo'}`;
}

function readLocalState(participantId, initialBalance) {
  const key = getStorageKey(participantId);
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return memoryFallback.get(key) || { balance: initialBalance, bestScore: null, attempts: 0 };
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return { balance: initialBalance, bestScore: null, attempts: 0 };
    }
    const parsed = JSON.parse(raw);
    return {
      balance: typeof parsed.balance === 'number' ? parsed.balance : initialBalance,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : null,
      attempts: typeof parsed.attempts === 'number' ? parsed.attempts : 0
    };
  } catch {
    return { balance: initialBalance, bestScore: null, attempts: 0 };
  }
}

function writeLocalState(participantId, state) {
  const key = getStorageKey(participantId);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(state));
    } else {
      memoryFallback.set(key, state);
    }
  } catch {
    // Ignore storage quota errors in sandboxed contexts
  }
}

/**
 * Token service abstraction supporting:
 * - 'standalone' mode: local demo balance persisted in localStorage (explicitly marked local/mock)
 * - 'portal' mode: delegates balance & deduction calls to configurable portal backend APIs
 */
export function createTokenService(portalConfig, participant = {}) {
  const mode = portalConfig?.mode === 'portal' && portalConfig?.apiBaseUrl ? 'portal' : 'standalone';
  const initialBalance =
    typeof participant.initialTokens === 'number'
      ? participant.initialTokens
      : portalConfig?.initialMockTokens ?? 5;
  const attemptCost = portalConfig?.trainingAttemptTokenCost ?? 1;
  const participantId = participant.participantId || 'standalone-demo';

  return {
    mode,
    isMock: mode === 'standalone',
    attemptCost,

    async getTokenSummary() {
      if (mode === 'portal') {
        const res = await fetch(
          `${portalConfig.apiBaseUrl}/participants/${encodeURIComponent(participantId)}/tokens`,
          { credentials: 'include' }
        );
        if (!res.ok) {
          throw new Error(`Portal token lookup failed (${res.status})`);
        }
        const data = await res.json();
        return {
          balance: data.balance,
          bestScore: data.bestScore ?? null,
          attempts: data.attempts ?? 0,
          isMock: false
        };
      }

      const local = readLocalState(participantId, initialBalance);
      return { ...local, isMock: true };
    },

    async consumeTrainingToken(score) {
      if (mode === 'portal') {
        const res = await fetch(
          `${portalConfig.apiBaseUrl}/participants/${encodeURIComponent(participantId)}/tokens/consume`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ cost: attemptCost, score })
          }
        );
        const data = await res.json();
        if (!res.ok) {
          return {
            ok: false,
            error: data.error || `Portal token deduction failed (${res.status})`,
            balance: data.balance,
            bestScore: data.bestScore,
            attempts: data.attempts,
            isMock: false
          };
        }
        return {
          ok: true,
          balance: data.balance,
          bestScore: data.bestScore,
          attempts: data.attempts,
          isMock: false
        };
      }

      const current = readLocalState(participantId, initialBalance);
      if (current.balance < attemptCost) {
        return {
          ok: false,
          error: `Insufficient demo tokens (need ${attemptCost}, available ${current.balance}).`,
          ...current,
          isMock: true
        };
      }

      const nextState = {
        balance: current.balance - attemptCost,
        bestScore:
          current.bestScore === null ? score : Math.max(current.bestScore, score),
        attempts: current.attempts + 1
      };
      writeLocalState(participantId, nextState);
      return { ok: true, ...nextState, isMock: true };
    },

    async refillTokens() {
      if (mode === 'portal') {
        const res = await fetch(
          `${portalConfig.apiBaseUrl}/participants/${encodeURIComponent(participantId)}/tokens/refill`,
          { method: 'POST', credentials: 'include' }
        );
        if (!res.ok) {
          throw new Error(`Portal token refill failed (${res.status})`);
        }
        const data = await res.json();
        return {
          balance: data.balance,
          bestScore: data.bestScore ?? null,
          attempts: data.attempts ?? 0,
          isMock: false
        };
      }
      const next = { balance: initialBalance, bestScore: null, attempts: 0 };
      writeLocalState(participantId, next);
      return { ...next, isMock: true };
    },

    resetMockTokens() {
      const next = { balance: initialBalance, bestScore: null, attempts: 0 };
      writeLocalState(participantId, next);
      return { ...next, isMock: true };
    }
  };
}
