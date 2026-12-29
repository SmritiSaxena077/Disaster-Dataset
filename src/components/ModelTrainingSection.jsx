import React, { useState } from 'react';
import { BrainCircuit, Lock, Play, Coins, Loader2, ShieldAlert } from 'lucide-react';
import { ML_MODELS, prepareClassificationSchema } from '../services/mlTrainingService.js';

export default function ModelTrainingSection({
  config,
  activeColumns,
  rows,
  validationConfirmed,
  liveValidation,
  tokenSummary,
  isTraining,
  onTrainModel
}) {
  const [selectedModel, setSelectedModel] = useState(
    config.ml?.defaultModel || 'decision_tree'
  );

  const isUnlocked = validationConfirmed && liveValidation.allPassed;
  const schema = prepareClassificationSchema(activeColumns);
  const cost = config.portal?.trainingAttemptTokenCost ?? 1;
  const hasTokens = tokenSummary.balance >= cost;

  return (
    <section
      id="section-training"
      className={`triage-card rounded-2xl border p-5 sm:p-6 ${
        isUnlocked ? 'border-blue-500/45' : 'border-slate-800'
      }`}
    >
      <div className="flex flex-col justify-between gap-3 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="font-mono-code text-xs font-bold uppercase tracking-widest text-blue-400">
            STEP 04 // CLASSIFICATION MODEL TRAINING
          </div>
          <h2 className="font-display mt-1 flex items-center gap-2 text-xl font-extrabold text-white">
            <BrainCircuit className={`h-5 w-5 ${isUnlocked ? 'text-blue-400' : 'text-slate-500'}`} />
            TRAIN YOUR AI MODEL
          </h2>
        </div>

        <span
          className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 font-mono-code text-xs font-semibold ${
            tokenSummary.isMock
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
              : 'border-blue-500/40 bg-blue-500/10 text-blue-200'
          }`}
        >
          {tokenSummary.isMock
            ? 'DEMO / MOCK MODE (Local Simulation)'
            : 'LIVE BACKEND MODE'}
        </span>
      </div>

      {/* Classification Task & Leakage Prevention Summary */}
      <div className="mt-4 grid gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs sm:grid-cols-2">
        <div>
          <div className="font-mono-code font-bold text-blue-300">
            TASK: BINARY CLASSIFICATION (PASS / FAIL)
          </div>
          <p className="mt-1 text-slate-300">
            Target <code className="text-emerald-300">result</code> is generated deterministically from original performance (<code className="text-slate-200">previous_score &gt;= 75</code>) and kept strictly separate from input features.
          </p>
        </div>

        <div>
          <div className="font-mono-code font-bold text-blue-300">
            INPUT FEATURES (X) &amp; FAIR SPLIT
          </div>
          <p className="mt-1 text-slate-300">
            Features used: <span className="font-mono-code text-white">{schema.inputFeatures.join(', ')}</span>.
            Excluded: <span className="font-mono-code text-slate-400">{schema.excludedColumns.join(', ')}</span>. Fixed 70/30 split (seed {config.ml?.randomSeed ?? 42}).
          </p>
        </div>
      </div>

      {!isUnlocked ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 px-4 py-8 text-center">
          <Lock className="h-7 w-7 text-amber-400" />
          <p className="mt-2 text-sm font-semibold text-white">
            Model Training is locked until your dataset passes validation
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Clean all 8 affected columns above and click <strong>Validate Dataset</strong>.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {tokenSummary.isMock && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Running in standalone <strong>Demo / Mock Mode</strong>. Training executes locally in your browser and uses local demo tokens rather than an external portal backend.
              </span>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-3">
            {ML_MODELS.map((model) => {
              const selected = selectedModel === model.id;
              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => setSelectedModel(model.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    selected
                      ? 'border-blue-400 bg-blue-500/15 shadow-[0_0_20px_rgba(59,130,246,0.2)]'
                      : 'border-slate-800 bg-slate-950/80 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{model.name}</span>
                    <span
                      className={`h-3 w-3 rounded-full border ${
                        selected ? 'border-blue-300 bg-blue-400' : 'border-slate-600'
                      }`}
                    />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {model.description}
                  </p>
                </button>
              );
            })}
          </div>

          {!hasTokens && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-3 text-sm font-semibold text-rose-200">
              Not enough tokens. Please contact the event organiser.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="font-mono-code text-xs text-slate-400">
              Cleaned dataset ready: {rows.length} rows × {activeColumns.length} cols | Cost: {cost} token
            </span>

            <button
              type="button"
              disabled={isTraining || !hasTokens}
              onClick={() => onTrainModel(selectedModel)}
              className="font-display inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-xs font-extrabold tracking-wider text-white shadow-[0_0_24px_rgba(37,99,235,0.4)] transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isTraining ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  TRAINING MODEL...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  TRAIN MODEL
                  <span className="inline-flex items-center gap-1 rounded bg-slate-950/35 px-1.5 py-0.5 font-mono-code text-[10px]">
                    <Coins className="h-3 w-3 text-amber-300" /> {cost}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
