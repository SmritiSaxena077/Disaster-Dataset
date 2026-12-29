import React, { useState, useMemo } from 'react';
import {
  Wrench,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Play
} from 'lucide-react';
import { sampleSuspiciousValues } from '../services/cleaningService.js';

export default function CleaningCard({
  colConfig,
  check,
  opsForCol,
  status,
  rows,
  activeColumns,
  onApplyCleaning
}) {
  const operations = colConfig.operations || [];
  const [selectedOpId, setSelectedOpId] = useState(operations[0]?.id || '');

  const selectedOp = useMemo(
    () => operations.find((op) => op.id === selectedOpId) || operations[0],
    [operations, selectedOpId]
  );

  const isDropped = !activeColumns.includes(colConfig.name);

  const examples = useMemo(() => {
    if (colConfig.name === 'city') {
      return isDropped ? ['Column removed'] : ['Mumbai', 'Bengaluru', 'Pune'];
    }
    if (colConfig.name === 'remarks') {
      return isDropped ? ['Column removed'] : ['"Needs extra coffee..."', '"Forgot pen once"'];
    }
    const found = sampleSuspiciousValues(colConfig.name, rows, 4);
    return found.length > 0 ? found : ['None remaining'];
  }, [colConfig.name, rows, isDropped]);

  const statusMeta = {
    CLEANED: {
      label: 'CLEANED',
      badge: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
      border: 'border-emerald-500/45',
      icon: CheckCircle2
    },
    INCORRECT: {
      label: 'NEEDS FIX',
      badge: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
      border: 'border-rose-500/50',
      icon: XCircle
    },
    UNRESOLVED: {
      label: 'PENDING',
      badge: 'border-amber-500/45 bg-amber-500/15 text-amber-300',
      border: 'border-amber-500/35',
      icon: AlertTriangle
    }
  }[status];

  const StatusIcon = statusMeta.icon;
  const lastOp = opsForCol[opsForCol.length - 1];

  return (
    <article
      data-testid={`cleaning-card-${colConfig.name}`}
      className={`triage-card flex flex-col justify-between rounded-xl border p-4 transition ${statusMeta.border}`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-mono-code text-[10px] uppercase tracking-widest text-slate-400">
              Column
            </div>
            <h3 className="font-mono-code text-base font-bold text-white">
              {colConfig.name}
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold ${statusMeta.badge}`}
          >
            <StatusIcon className="h-3 w-3" />
            {statusMeta.label}
          </span>
        </div>

        <div className="mt-2.5 rounded-lg border border-slate-800 bg-slate-950/80 p-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
            <Wrench className="h-3.5 w-3.5 shrink-0" />
            {colConfig.impurityType}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            {colConfig.explanation}
          </p>
        </div>

        <div className="mt-2.5">
          <div className="font-mono-code text-[10px] uppercase text-slate-400">
            Example incorrect values
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {examples.map((ex, i) => (
              <span
                key={`${ex}-${i}`}
                className={`rounded border px-1.5 py-0.5 font-mono-code text-[11px] ${
                  status === 'CLEANED'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                }`}
              >
                {ex}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-3">
          <label
            htmlFor={`select-op-${colConfig.name}`}
            className="block font-mono-code text-[10px] uppercase tracking-wider text-slate-400"
          >
            Preprocessing technique
          </label>
          <select
            id={`select-op-${colConfig.name}`}
            value={selectedOpId}
            onChange={(e) => setSelectedOpId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100 focus:border-blue-400 focus:outline-none"
          >
            {operations.map((op) => (
              <option key={op.id} value={op.id}>
                {op.label}
              </option>
            ))}
          </select>
          {selectedOp && (
            <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
              {selectedOp.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 space-y-2 border-t border-slate-800/80 pt-3">
        {status === 'INCORRECT' && check && (
          <div className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
            {check.explanation}
          </div>
        )}

        {lastOp && status === 'CLEANED' && (
          <div className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-200">
            Applied: {lastOp.operationLabel}
          </div>
        )}

        <button
          type="button"
          onClick={() => onApplyCleaning(colConfig.name, selectedOpId)}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Apply
        </button>
      </div>
    </article>
  );
}
