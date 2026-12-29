import React from 'react';
import { AlertTriangle, Database, Coins, ArrowRight, Layers, ShieldAlert } from 'lucide-react';

export default function StartScreen({ config, tokenSummary, totalRows, totalColumns, onStart }) {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
      <div className="triage-card overflow-hidden rounded-2xl border border-rose-500/40">
        {/* Industrial Caution Tape Strip */}
        <div className="hazard-stripe h-3 w-full" />

        <div className="p-6 sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-md border border-rose-500/50 bg-rose-500/15 px-3 py-1 font-mono-code text-xs font-bold tracking-wider text-rose-300">
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-emergency-dot" />
            INCIDENT RESPONSE // DATA CORRUPTION DETECTED
          </div>

          <h1 className="font-display mt-5 text-4xl font-black tracking-wider text-white sm:text-5xl">
            {config.mission.title}
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {config.mission.subtitle}
          </p>

          {/* Key Metadata Pills */}
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-amber-500/30 bg-slate-950/80 p-3.5">
              <div className="font-mono-code text-[11px] uppercase text-slate-400">Difficulty</div>
              <div className="mt-1 font-bold text-amber-300">{config.mission.difficulty}</div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
              <div className="flex items-center gap-1 font-mono-code text-[11px] uppercase text-slate-400">
                <Database className="h-3 w-3 text-blue-400" />
                Dataset
              </div>
              <div className="mt-1 font-bold text-slate-100">{config.mission.datasetLabel}</div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
              <div className="font-mono-code text-[11px] uppercase text-slate-400">Records</div>
              <div className="mt-1 font-bold text-slate-100">{totalRows}</div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
              <div className="flex items-center gap-1 font-mono-code text-[11px] uppercase text-slate-400">
                <Layers className="h-3 w-3 text-blue-400" />
                Columns
              </div>
              <div className="mt-1 font-bold text-slate-100">{totalColumns}</div>
            </div>

            <div className="col-span-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 sm:col-span-1">
              <div className="flex items-center gap-1 font-mono-code text-[11px] uppercase text-amber-300">
                <Coins className="h-3 w-3" />
                Tokens
              </div>
              <div className="mt-1 font-bold text-amber-200">
                {tokenSummary.balance}{' '}
                <span className="font-mono-code text-[10px] font-normal text-amber-300/80">
                  ({tokenSummary.isMock ? 'Demo' : 'Live'})
                </span>
              </div>
            </div>
          </div>

          {/* What you'll do */}
          <div className="mt-7 grid gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs text-slate-300 sm:grid-cols-3 sm:text-sm">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>
                <strong className="text-white">1. Triage &amp; Clean:</strong> Fix all 8 corrupted columns in the student dataset.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">2. Validate:</strong> Pass real data checks to unlock model training.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
              <span>
                <strong className="text-white">3. Train &amp; Score:</strong> Predict PASS/FAIL and earn up to 100 marks.
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStart}
              className="font-display inline-flex items-center gap-2.5 rounded-xl bg-rose-600 px-7 py-3.5 text-sm font-extrabold tracking-wider text-white shadow-[0_0_28px_rgba(225,29,72,0.45)] transition hover:bg-rose-500"
            >
              START CHALLENGE
              <ArrowRight className="h-4 w-4" />
            </button>

            <span className="font-mono-code text-xs text-slate-400">
              1 token = 1 model training attempt (cleaning is free)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
