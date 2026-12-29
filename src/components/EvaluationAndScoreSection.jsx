import React from 'react';
import {
  BarChart3,
  CheckCircle2,
  XCircle,
  Trophy,
  Download,
  FileJson,
  RotateCcw,
  ExternalLink
} from 'lucide-react';

function pct(v) {
  return `${(v * 100).toFixed(1)}%`;
}

export default function EvaluationAndScoreSection({
  latestAttempt,
  attemptHistory,
  bestScore,
  tokenSummary,
  onDownloadCsv,
  onDownloadJson,
  onTrainAnother,
  onReturnToPortal
}) {
  if (!latestAttempt) return null;

  const { evalResult, scoreBreakdown, modelName } = latestAttempt;
  const { metrics, predictions, correctCount, incorrectCount, testCount, trainCount } = evalResult;
  const { tp, tn, fp, fn } = metrics.confusionMatrix;

  const metricCards = [
    {
      label: 'Accuracy',
      value: pct(metrics.accuracy),
      desc: 'Overall share of held-out test students predicted correctly.'
    },
    {
      label: 'Precision',
      value: pct(metrics.precision),
      desc: 'Of students predicted as PASS, how many actually passed.'
    },
    {
      label: 'Recall',
      value: pct(metrics.recall),
      desc: 'Of all students who truly passed, how many the model caught.'
    },
    {
      label: 'F1-score',
      value: pct(metrics.f1),
      desc: 'Harmonic balance between Precision and Recall on test data.'
    }
  ];

  return (
    <div id="section-evaluation" className="space-y-6">
      {/* Model Evaluation Section */}
      <section className="triage-card rounded-2xl border border-blue-500/40 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <div className="font-mono-code text-xs font-bold uppercase tracking-widest text-blue-400">
              STEP 05 // HELD-OUT TEST SET EVALUATION
            </div>
            <h2 className="font-display mt-1 flex items-center gap-2 text-xl font-extrabold text-white">
              <BarChart3 className="h-5 w-5 text-blue-400" />
              MODEL EVALUATION — {modelName.toUpperCase()}
            </h2>
          </div>

          <span className="font-mono-code rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs text-blue-200">
            Evaluated on {testCount} unseen test rows ({trainCount} train rows)
          </span>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {metricCards.map((m) => (
            <div key={m.label} className="rounded-xl border border-blue-500/30 bg-slate-950/85 p-4">
              <div className="font-mono-code text-xs text-blue-300">{m.label}</div>
              <div className="font-display mt-1 text-2xl font-extrabold text-white">{m.value}</div>
              <p className="mt-1.5 text-[11px] leading-snug text-slate-400">{m.desc}</p>
            </div>
          ))}
        </div>

        {/* Confusion Matrix + Actual vs Predicted Labels */}
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-4 lg:col-span-5">
            <h3 className="font-mono-code text-xs font-bold uppercase tracking-wider text-blue-300">
              Confusion Matrix (Test Set)
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-center font-mono-code text-xs">
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
                <div className="text-[11px] text-emerald-300">True Positive</div>
                <div className="font-display mt-1 text-xl font-bold text-emerald-200">{tp}</div>
              </div>
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3">
                <div className="text-[11px] text-rose-300">False Positive</div>
                <div className="font-display mt-1 text-xl font-bold text-rose-200">{fp}</div>
              </div>
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3">
                <div className="text-[11px] text-rose-300">False Negative</div>
                <div className="font-display mt-1 text-xl font-bold text-rose-200">{fn}</div>
              </div>
              <div className="rounded-lg border border-blue-500/40 bg-blue-500/10 p-3">
                <div className="text-[11px] text-blue-300">True Negative</div>
                <div className="font-display mt-1 text-xl font-bold text-blue-200">{tn}</div>
              </div>
            </div>

            <div className="mt-3 flex justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 font-mono-code text-xs">
              <span className="text-emerald-300">Correct predictions: {correctCount}</span>
              <span className="text-rose-300">Incorrect predictions: {incorrectCount}</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-4 lg:col-span-7">
            <h3 className="font-mono-code text-xs font-bold uppercase tracking-wider text-blue-300">
              Actual vs Predicted Test Labels
            </h3>
            <div className="mt-3 max-h-60 overflow-y-auto rounded-lg border border-slate-800">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-slate-950 font-mono-code text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Student ID</th>
                    <th className="px-3 py-2">Actual Label</th>
                    <th className="px-3 py-2">Predicted Label</th>
                    <th className="px-3 py-2">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono-code">
                  {predictions.map((p) => (
                    <tr key={p.student_id}>
                      <td className="px-3 py-2 text-slate-200">{p.student_id}</td>
                      <td className="px-3 py-2 text-slate-300">{p.actualLabel}</td>
                      <td className="px-3 py-2 text-blue-200">{p.predictedLabel}</td>
                      <td className="px-3 py-2">
                        {p.correct ? (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-300">
                            <XCircle className="h-3.5 w-3.5" /> Incorrect
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Final Result & 100-Mark Breakdown Screen */}
      <section className="triage-card rounded-2xl border border-emerald-500/45 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <div className="font-mono-code text-xs font-bold uppercase tracking-widest text-emerald-400">
              FINAL EVALUATION SUMMARY
            </div>
            <h2 className="font-display mt-1 flex items-center gap-2 text-2xl font-black text-white">
              <Trophy className="h-6 w-6 text-amber-400" />
              MISSION COMPLETED
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-4 py-2 text-right">
              <div className="font-mono-code text-[10px] uppercase text-emerald-300">
                Attempt Score
              </div>
              <div className="font-display text-2xl font-black text-white">
                {scoreBreakdown.finalScore} <span className="text-sm font-normal text-slate-300">/ 100</span>
              </div>
            </div>
            <div className="rounded-xl border border-amber-500/45 bg-amber-500/15 px-4 py-2 text-right">
              <div className="font-mono-code text-[10px] uppercase text-amber-300">
                Best Leaderboard Score
              </div>
              <div className="font-display text-2xl font-black text-amber-200">
                {bestScore ?? scoreBreakdown.finalScore} <span className="text-sm font-normal text-amber-300/80">/ 100</span>
              </div>
            </div>
          </div>
        </div>

        {/* 40 + 40 + 20 Breakdown */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300">A. Data Preprocessing</span>
              <span className="font-display font-bold text-white">
                {scoreBreakdown.preprocessingMarks} / {scoreBreakdown.maxPreprocessingMarks}
              </span>
            </div>
            <ul className="mt-2.5 space-y-1 text-[11px] text-slate-300">
              {scoreBreakdown.preprocessingItems.map((item) => (
                <li key={item.column} className="flex justify-between">
                  <span className="font-mono-code">{item.column}</span>
                  <span className={item.passed ? 'text-emerald-300' : 'text-rose-400'}>
                    {item.awarded}/{item.max}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-300">B. Model Performance</span>
              <span className="font-display font-bold text-white">
                {scoreBreakdown.modelMarks} / {scoreBreakdown.maxModelMarks}
              </span>
            </div>
            <p className="mt-2 font-mono-code text-[11px] text-slate-400">
              (Acc×15) + (Prec×5) + (Rec×5) + (F1×15)
            </p>
            <div className="mt-2.5 space-y-1 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Selected Model</span>
                <span className="font-semibold text-blue-200">{modelName}</span>
              </div>
              <div className="flex justify-between">
                <span>Accuracy / F1</span>
                <span className="font-mono-code">{pct(metrics.accuracy)} / {pct(metrics.f1)}</span>
              </div>
              <div className="flex justify-between">
                <span>Precision / Recall</span>
                <span className="font-mono-code">{pct(metrics.precision)} / {pct(metrics.recall)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-300">C. Data Handling &amp; Completion</span>
              <span className="font-display font-bold text-white">
                {scoreBreakdown.dataHandlingMarks} / {scoreBreakdown.maxDataHandlingMarks}
              </span>
            </div>
            <ul className="mt-2.5 space-y-1 text-[11px] text-slate-300">
              {scoreBreakdown.handlingBreakdown.map((h) => (
                <li key={h.label} className="flex justify-between gap-2">
                  <span>{h.label}</span>
                  <span className={h.awarded > 0 ? 'text-emerald-300' : 'text-slate-500'}>
                    {h.awarded}/{h.max}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 border-t border-slate-800 pt-2 font-mono-code text-[11px] text-amber-200">
              Tokens used: {tokenSummary.tokensUsed ?? attemptHistory.length} • Remaining: {tokenSummary.balance}
            </div>
          </div>
        </div>

        {/* Attempt History Table */}
        <div>
          <h3 className="mb-2 font-mono-code text-xs font-bold uppercase tracking-wider text-slate-300">
            Attempt History (Highest Valid Score Retained)
          </h3>
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#050811]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950 font-mono-code text-[11px] uppercase text-slate-400">
                  <th className="px-4 py-2.5">Attempt</th>
                  <th className="px-4 py-2.5">Model</th>
                  <th className="px-4 py-2.5">Tokens Used</th>
                  <th className="px-4 py-2.5">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {attemptHistory.map((att) => (
                  <tr key={att.attemptId}>
                    <td className="px-4 py-2.5 font-mono-code text-slate-300">#{att.attemptNumber}</td>
                    <td className="px-4 py-2.5 font-semibold text-blue-200">{att.modelName}</td>
                    <td className="px-4 py-2.5 font-mono-code text-slate-300">{att.tokensUsed}</td>
                    <td className="px-4 py-2.5 font-display font-bold text-emerald-300">
                      {att.score} / 100
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-200 hover:border-blue-400"
          >
            <FileJson className="h-4 w-4" />
            Download result as JSON
          </button>

          <button
            type="button"
            onClick={onDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20"
          >
            <Download className="h-4 w-4" />
            Download cleaned dataset as CSV
          </button>

          {tokenSummary.balance > 0 && (
            <button
              type="button"
              onClick={onTrainAnother}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/45 bg-blue-500/15 px-4 py-2.5 text-xs font-bold text-blue-200 hover:bg-blue-500/25"
            >
              <RotateCcw className="h-4 w-4" />
              Train another model
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToPortal}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-700"
          >
            Return to event portal
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
