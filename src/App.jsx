import React, { useState } from 'react';
import {
  ShieldCheck,
  Undo2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  X,
  Wrench
} from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import StepProgressBar from './components/StepProgressBar.jsx';
import StartScreen from './components/StartScreen.jsx';
import DatasetTable from './components/DatasetTable.jsx';
import CleaningCard from './components/CleaningCard.jsx';
import ModelTrainingSection from './components/ModelTrainingSection.jsx';
import EvaluationAndScoreSection from './components/EvaluationAndScoreSection.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import { useMissionState } from './hooks/useMissionState.js';
import {
  datasetToCsv,
  buildMissionReportData,
  downloadTextFile
} from './services/exportService.js';

export function DatasetDisasterApp({
  configOverrides,
  participant,
  onEvaluationComplete,
  onReturnToPortal
} = {}) {
  const mission = useMissionState({
    configOverrides,
    participant,
    onEvaluationComplete,
    onReturnToPortal
  });
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleDownloadCsv = () => {
    const csv = datasetToCsv(mission.rows, mission.activeColumns);
    downloadTextFile(csv, 'student_performance_cleaned.csv', 'text/csv;charset=utf-8');
  };

  const handleDownloadJson = () => {
    const report = buildMissionReportData({
      participantId: mission.participantId,
      config: mission.config,
      initialRowCount: mission.initialRowCount,
      initialColumnCount: mission.initialColumnCount,
      rows: mission.rows,
      activeColumns: mission.activeColumns,
      operationHistory: mission.operationHistory,
      validationResult: mission.liveValidation,
      scoreBreakdown: mission.liveScoreBreakdown,
      latestAttempt: mission.latestAttempt,
      attemptHistory: mission.attemptHistory,
      bestScore: mission.bestScore,
      tokenSummary: mission.tokenSummary,
      elapsedSeconds: mission.elapsedSeconds
    });
    downloadTextFile(
      JSON.stringify(report, null, 2),
      'dataset_disaster_result.json',
      'application/json;charset=utf-8'
    );
  };

  const handleTrainAnother = () => {
    const el = document.getElementById('section-training');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const noticeStyles = {
    success: 'border-emerald-500/50 bg-emerald-950/90 text-emerald-100',
    warning: 'border-amber-500/50 bg-amber-950/90 text-amber-100',
    error: 'border-rose-500/50 bg-rose-950/90 text-rose-100',
    info: 'border-blue-500/50 bg-blue-950/90 text-blue-100'
  };

  const NoticeIcon =
    mission.notice?.type === 'success'
      ? CheckCircle2
      : mission.notice?.type === 'error'
        ? XCircle
        : mission.notice?.type === 'warning'
          ? AlertTriangle
          : Info;

  return (
    <div className="min-h-screen pb-14">
      <Navbar
        participantId={mission.participantId}
        tokenSummary={mission.tokenSummary}
        started={mission.started}
        onResetRequest={() => setConfirmResetOpen(true)}
      />

      <StepProgressBar currentStep={mission.currentStep} />

      {mission.notice && (
        <div className="fixed right-4 bottom-4 z-40 w-[min(92vw,380px)]">
          <div
            role="status"
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs shadow-2xl ${
              noticeStyles[mission.notice.type] || noticeStyles.info
            }`}
          >
            <NoticeIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1 leading-relaxed">{mission.notice.message}</span>
            <button
              type="button"
              onClick={() => mission.setNotice(null)}
              aria-label="Close notification"
              className="opacity-75 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {!mission.started ? (
        <StartScreen
          config={mission.config}
          tokenSummary={mission.tokenSummary}
          totalRows={mission.rows.length}
          totalColumns={mission.activeColumns.length}
          onStart={mission.startChallenge}
        />
      ) : (
        <main className="mx-auto max-w-6xl space-y-8 px-4 pt-6 sm:px-6">
          {/* Step 2: Inspect Dataset */}
          <DatasetTable
            config={mission.config}
            rows={mission.rows}
            activeColumns={mission.activeColumns}
            initialRowCount={mission.initialRowCount}
            initialColumnCount={mission.initialColumnCount}
            validationChecks={mission.liveValidation.checks}
          />

          {/* Step 3: Clean Dataset (8 Cleaning Cards + Validate) */}
          <section className="space-y-4">
            <div className="triage-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 p-5">
              <div>
                <div className="font-mono-code text-xs font-bold uppercase tracking-widest text-amber-400">
                  STEP 03 // DATA PREPROCESSING ({mission.liveValidation.passedCount}/
                  {mission.cleaningCards.length} CLEANED)
                </div>
                <h2 className="font-display mt-1 flex items-center gap-2 text-xl font-extrabold text-white">
                  <Wrench className="h-5 w-5 text-amber-400" />
                  FIX CORRUPTED COLUMNS ({mission.cleaningCards.length} ISSUES)
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={mission.undoLast}
                  disabled={!mission.canUndo}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Undo2 className="h-4 w-4" />
                  Undo
                </button>

                <button
                  type="button"
                  onClick={mission.validateNow}
                  className="font-display inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold tracking-wider text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition hover:bg-emerald-400"
                >
                  <ShieldCheck className="h-4 w-4" />
                  VALIDATE DATASET
                </button>
              </div>
            </div>

            {mission.validationConfirmed && mission.liveValidation.allPassed && (
              <div className="rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-200">
                All {mission.liveValidation.totalChecks} columns passed validation! Scroll down to train your AI model.
              </div>
            )}

            {mission.hasValidatedOnce && !mission.liveValidation.allPassed && (
              <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
                Validation failed. Remaining columns to fix:{' '}
                <strong className="font-mono-code">
                  {mission.liveValidation.failedColumns.join(', ')}
                </strong>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {mission.cleaningCards.map((card) => (
                <CleaningCard
                  key={card.colConfig.name}
                  colConfig={card.colConfig}
                  check={card.check}
                  opsForCol={card.opsForCol}
                  status={card.status}
                  rows={mission.rows}
                  activeColumns={mission.activeColumns}
                  onApplyCleaning={mission.applyCleaning}
                />
              ))}
            </div>

            {mission.operationHistory.length > 0 && (
              <div className="triage-card rounded-xl border border-slate-800 p-4">
                <div className="mb-2 font-mono-code text-xs font-bold uppercase tracking-wider text-slate-400">
                  Selected Preprocessing Operations ({mission.operationHistory.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {mission.operationHistory.map((op) => (
                    <span
                      key={op.id}
                      className={`rounded-lg border px-2.5 py-1 font-mono-code text-[11px] ${
                        op.passedColumnValidation
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                          : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                      }`}
                    >
                      {op.column}: {op.operationLabel}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Step 4: Train Model */}
          <ModelTrainingSection
            config={mission.config}
            activeColumns={mission.activeColumns}
            rows={mission.rows}
            validationConfirmed={mission.validationConfirmed}
            liveValidation={mission.liveValidation}
            tokenSummary={mission.tokenSummary}
            isTraining={mission.isTraining}
            onTrainModel={mission.trainAndEvaluateModel}
          />

          {/* Step 5: Evaluate Model & Final Score */}
          <EvaluationAndScoreSection
            latestAttempt={mission.latestAttempt}
            attemptHistory={mission.attemptHistory}
            bestScore={mission.bestScore}
            tokenSummary={mission.tokenSummary}
            onDownloadCsv={handleDownloadCsv}
            onDownloadJson={handleDownloadJson}
            onTrainAnother={handleTrainAnother}
            onReturnToPortal={mission.returnToPortal}
          />
        </main>
      )}

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Dataset?"
        message="This restores the original 30 corrupted records and clears your preprocessing history."
        confirmLabel="Reset Dataset"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={() => {
          mission.resetChallenge();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}

export default DatasetDisasterApp;
