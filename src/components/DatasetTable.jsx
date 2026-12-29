import React, { useMemo, useState } from 'react';
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Trash2,
  Info
} from 'lucide-react';
import { inspectCell, isMissingValue, rowHasCellCorruption } from '../services/cleaningService.js';

export default function DatasetTable({
  config,
  rows,
  activeColumns,
  initialRowCount,
  initialColumnCount,
  validationChecks
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'suspicious'

  const removedColumns = useMemo(
    () =>
      config.columns
        .map((c) => c.name)
        .filter((colName) => !activeColumns.includes(colName)),
    [config.columns, activeColumns]
  );

  const removedRowsCount = Math.max(0, initialRowCount - rows.length);

  const checkByColumn = useMemo(() => {
    const map = {};
    for (const chk of validationChecks) {
      map[chk.column] = chk;
    }
    return map;
  }, [validationChecks]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (filterMode === 'suspicious' && !rowHasCellCorruption(row, activeColumns)) {
        return false;
      }
      if (!q) return true;
      return activeColumns.some((col) => {
        const val = row[col];
        const text = isMissingValue(val) ? 'null' : String(val).toLowerCase();
        return text.includes(q);
      });
    });
  }, [rows, activeColumns, searchQuery, filterMode]);

  const suspiciousRowCount = useMemo(
    () => rows.filter((r) => rowHasCellCorruption(r, activeColumns)).length,
    [rows, activeColumns]
  );

  return (
    <section
      id="section-scanner"
      className="triage-card rounded-2xl border border-slate-800 p-5 sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2 font-mono-code text-xs font-bold uppercase tracking-widest text-rose-400">
            <span>STEP 02 // INSPECT CORRUPTED DATASET</span>
            <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300">
              {rows.length} rows × {activeColumns.length} cols
            </span>
          </div>
          <h2 className="font-display mt-1 text-xl font-extrabold tracking-wide text-white">
            STUDENT PERFORMANCE DATASET
          </h2>
        </div>

        {/* Search & Filter controls */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student ID or values..."
              aria-label="Search dataset records"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 py-2 pr-3 pl-9 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:w-64"
            />
          </div>

          <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterMode === 'all'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              All Records ({rows.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('suspicious')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterMode === 'suspicious'
                  ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Suspicious Only ({suspiciousRowCount})
            </button>
          </div>
        </div>
      </div>

      {/* Color & Icon Legend + Removal Telemetry */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-slate-950/75 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-3 w-3 rounded border border-rose-400/70 bg-rose-500/35" />
            Corrupted / Invalid Cell
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-3 w-3 rounded border border-amber-400/70 bg-amber-500/25" />
            Irrelevant / Distractor Column
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            Impure Column Header
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Clean / Verified Column
          </span>
        </div>

        {(removedColumns.length > 0 || removedRowsCount > 0) && (
          <div className="flex flex-wrap items-center gap-3 font-mono-code text-[11px] text-amber-300">
            {removedRowsCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5">
                <Trash2 className="h-3 w-3" />
                {removedRowsCount} row(s) removed (of {initialRowCount})
              </span>
            )}
            {removedColumns.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-cyan-200">
                <Info className="h-3 w-3" />
                Dropped cols ({removedColumns.length}/{initialColumnCount}): {removedColumns.join(', ')}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Scrollable Dataset Table */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800 bg-[#050811]">
        {filteredRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-400/80" />
            <p className="mt-3 text-sm font-semibold text-slate-200">
              {filterMode === 'suspicious'
                ? 'No cell-level suspicious values match the current filter.'
                : 'No records match your search query.'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {filterMode === 'suspicious'
                ? 'Switch to "All Records" or verify column-level rules in Validation Centre.'
                : 'Try clearing the search box to inspect all active rows.'}
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[960px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/95">
                <th className="px-3 py-3 font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  #
                </th>
                {activeColumns.map((colName) => {
                  const colConfig = config.columns.find((c) => c.name === colName);
                  const chk = checkByColumn[colName];
                  const isCleanCol = !colConfig?.hasImpurity || Boolean(chk?.passed);
                  const isDistractor =
                    (colName === 'city' || colName === 'remarks') &&
                    (colConfig?.relevanceRule || 'must_drop') === 'must_drop';

                  return (
                    <th
                      key={colName}
                      className={`whitespace-nowrap px-3.5 py-3 font-mono-code text-xs font-bold tracking-wide ${
                        isCleanCol
                          ? 'text-emerald-300'
                          : isDistractor
                            ? 'text-amber-300'
                            : 'text-rose-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {isCleanCol ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                            aria-label="Clean column"
                          />
                        ) : (
                          <AlertTriangle
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isDistractor ? 'text-amber-400' : 'text-rose-400'
                            }`}
                            aria-label="Column requires attention"
                          />
                        )}
                        <span>{colName}</span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredRows.map((row, idx) => (
                <tr
                  key={row.student_id || idx}
                  className="transition hover:bg-cyan-500/5"
                >
                  <td className="px-3 py-2.5 font-mono-code text-[11px] text-slate-500">
                    {idx + 1}
                  </td>
                  {activeColumns.map((colName) => {
                    const rawVal = row[colName];
                    const cellStatus = inspectCell(colName, rawVal);
                    const colConfig = config.columns.find((c) => c.name === colName);
                    const isDistractorCol =
                      (colName === 'city' || colName === 'remarks') &&
                      (colConfig?.relevanceRule || 'must_drop') === 'must_drop';

                    let cellClasses = 'text-slate-200';
                    if (cellStatus.suspicious) {
                      cellClasses =
                        'bg-rose-500/18 text-rose-200 font-semibold ring-1 ring-inset ring-rose-500/40';
                    } else if (isDistractorCol) {
                      cellClasses = 'bg-amber-500/8 text-amber-200/90';
                    }

                    const displayValue = isMissingValue(rawVal) ? 'NULL' : String(rawVal);

                    return (
                      <td
                        key={colName}
                        title={
                          cellStatus.suspicious
                            ? cellStatus.reason
                            : isDistractorCol
                              ? 'Irrelevant/distractor feature column'
                              : undefined
                        }
                        className={`max-w-[230px] truncate px-3.5 py-2.5 font-mono-code text-xs ${cellClasses}`}
                      >
                        {isMissingValue(rawVal) ? (
                          <span className="inline-flex items-center rounded border border-rose-400/50 bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-rose-200">
                            NULL
                          </span>
                        ) : (
                          displayValue
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
