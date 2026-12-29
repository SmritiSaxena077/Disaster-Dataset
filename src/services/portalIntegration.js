export const EVALUATION_COMPLETE_EVENT = 'dataset-disaster:evaluation-complete';

/**
 * Builds the exact integration payload specified for parent event portals.
 */
export function buildEvaluationCompletePayload({
  participantId,
  modelName,
  preprocessingOperations,
  validationResults,
  metrics,
  scoreBreakdown,
  finalScore,
  tokenBalance,
  attemptNumber
}) {
  return {
    participantId: participantId || 'standalone-demo',
    modelName,
    preprocessingOperations,
    validationResults,
    metrics,
    scoreBreakdown,
    finalScore,
    tokenBalance,
    attemptNumber
  };
}

/**
 * Configurable portal integration client.
 * Uses real HTTP endpoints when portal.mode === 'portal' and apiBaseUrl is set,
 * or standalone mock responses when running without a backend.
 */
export function createPortalIntegration(portalConfig = {}) {
  const isPortal = portalConfig.mode === 'portal' && Boolean(portalConfig.apiBaseUrl);
  const baseUrl = portalConfig.apiBaseUrl || '';

  return {
    isPortal,

    async authenticateParticipant(participantId) {
      if (!isPortal) {
        return { authenticated: true, participantId: participantId || 'standalone-demo', isMock: true };
      }
      const res = await fetch(`${baseUrl}/participants/${encodeURIComponent(participantId)}/tokens`, {
        credentials: 'include'
      });
      if (!res.ok) throw new Error(`Auth check failed (${res.status})`);
      const data = await res.json();
      return { authenticated: true, participantId: data.participantId, isMock: false };
    },

    async fetchTokenBalance(participantId) {
      if (!isPortal) {
        return { balance: portalConfig.initialMockTokens ?? 5, isMock: true };
      }
      const res = await fetch(`${baseUrl}/participants/${encodeURIComponent(participantId)}/tokens`, {
        credentials: 'include'
      });
      if (!res.ok) throw new Error(`Token fetch failed (${res.status})`);
      return res.json();
    },

    async saveFinalScoreAndAttempt(payload) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(EVALUATION_COMPLETE_EVENT, { detail: payload }));
      }
      if (!isPortal) {
        return { ok: true, isMock: true, payload };
      }
      const res = await fetch(`${baseUrl}/missions/handoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`Portal handoff failed (${res.status})`);
      return res.json();
    }
  };
}
