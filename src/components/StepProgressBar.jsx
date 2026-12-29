import React from 'react';
import { Check } from 'lucide-react';

const STEPS = [
  { num: 1, label: 'Start Challenge' },
  { num: 2, label: 'Inspect Dataset' },
  { num: 3, label: 'Clean Dataset' },
  { num: 4, label: 'Train Model' },
  { num: 5, label: 'Evaluate & Score' }
];

export default function StepProgressBar({ currentStep }) {
  return (
    <div className="border-b border-slate-800/80 bg-[#080c16]/90">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3" aria-label="Challenge progress">
          {STEPS.map((step) => {
            const isDone = currentStep > step.num;
            const isCurrent = currentStep === step.num;
            return (
              <li
                key={step.num}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${
                  isDone
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : isCurrent
                      ? 'border-blue-500/60 bg-blue-500/15 text-blue-100'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400'
                }`}
              >
                <span
                  className={`font-mono-code flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    isDone
                      ? 'bg-emerald-500 text-slate-950'
                      : isCurrent
                        ? 'bg-blue-500 text-white'
                        : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : step.num}
                </span>
                <span className="truncate font-medium">{step.label}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
