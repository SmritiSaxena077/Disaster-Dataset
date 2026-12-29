import React from 'react';
import { ShieldAlert, Coins, RotateCcw, User } from 'lucide-react';

export default function Navbar({
  participantId,
  tokenSummary,
  started,
  onResetRequest
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#070a12]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/50 bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-sm font-extrabold tracking-wider text-white sm:text-base">
              DATASET DISASTER
            </div>
            <div className="font-mono-code text-[11px] text-slate-400">
              Student Performance Triage
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono-code text-xs text-slate-200">
            <User className="h-3.5 w-3.5 text-blue-400" />
            <span>{participantId}</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 font-mono-code text-xs">
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-bold text-amber-200">{tokenSummary.balance} Tokens</span>
            <span className="text-[10px] text-amber-300/80">
              ({tokenSummary.isMock ? 'Demo' : 'Live'})
            </span>
          </div>

          {started && (
            <button
              type="button"
              onClick={onResetRequest}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
