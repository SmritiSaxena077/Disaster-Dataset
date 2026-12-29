const MONTH_MAP = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12
};

export function isMissingValue(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    return trimmed === '' || trimmed === 'null' || trimmed === 'nan' || trimmed === 'n/a' || trimmed === 'undefined';
  }
  return typeof value === 'number' && Number.isNaN(value);
}

export function computeMean(numbers) {
  if (!numbers.length) return 0;
  const sum = numbers.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / numbers.length) * 10) / 10;
}

export function computeMedian(numbers) {
  if (!numbers.length) return 0;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
  }
  return sorted[mid];
}

function isValidCalendarDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function isStrictIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  return isValidCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

export function parseToIsoDate(value) {
  if (isMissingValue(value)) return null;
  const raw = String(value).trim();

  // YYYY-MM-DD or YYYY/MM/DD
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(raw);
  if (m) {
    const [, y, mo, d] = m.map(Number);
    if (isValidCalendarDate(y, mo, d)) {
      return `${y}-${pad2(mo)}-${pad2(d)}`;
    }
    return null;
  }

  // DD/MM/YYYY
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    const y = Number(m[3]);
    if (isValidCalendarDate(y, mo, d)) {
      return `${y}-${pad2(mo)}-${pad2(d)}`;
    }
    return null;
  }

  // MM-DD-YYYY (or DD-MM-YYYY fallback if first part > 12)
  m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(raw);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const y = Number(m[3]);
    if (a > 12 && isValidCalendarDate(y, b, a)) {
      return `${y}-${pad2(b)}-${pad2(a)}`;
    }
    if (isValidCalendarDate(y, a, b)) {
      return `${y}-${pad2(a)}-${pad2(b)}`;
    }
    return null;
  }

  // DD Mon YYYY (e.g. 15 Mar 2026)
  m = /^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/.exec(raw);
  if (m) {
    const d = Number(m[1]);
    const mo = MONTH_MAP[m[2].slice(0, 3).toLowerCase()];
    const y = Number(m[3]);
    if (mo && isValidCalendarDate(y, mo, d)) {
      return `${y}-${pad2(mo)}-${pad2(d)}`;
    }
  }

  return null;
}

/**
 * Inspects a single cell value for cell-level corruption.
 * Used for highlighting cells and filtering suspicious rows.
 */
export function inspectCell(columnName, value) {
  switch (columnName) {
    case 'age':
      if (isMissingValue(value) || typeof value !== 'number' || value <= 0) {
        return { suspicious: true, reason: 'Missing or null age value' };
      }
      return { suspicious: false, reason: null };

    case 'gender':
      if (value !== 'Male' && value !== 'Female') {
        return { suspicious: true, reason: 'Inconsistent capitalization / label' };
      }
      return { suspicious: false, reason: null };

    case 'study_hours':
      if (isMissingValue(value) || typeof value !== 'number' || value < 0) {
        return { suspicious: true, reason: 'Negative or invalid study hours' };
      }
      return { suspicious: false, reason: null };

    case 'attendance_pct':
      if (isMissingValue(value) || typeof value !== 'number' || value < 0 || value > 100) {
        return { suspicious: true, reason: 'Outside valid 0–100% range' };
      }
      return { suspicious: false, reason: null };

    case 'internet_access':
      if (value !== 'Yes' && value !== 'No') {
        return { suspicious: true, reason: 'Non-standard boolean label (use Yes/No)' };
      }
      return { suspicious: false, reason: null };

    case 'exam_date':
      if (!isStrictIsoDate(value)) {
        return { suspicious: true, reason: 'Non-ISO date format (expected YYYY-MM-DD)' };
      }
      return { suspicious: false, reason: null };

    default:
      return { suspicious: false, reason: null };
  }
}

export function rowHasCellCorruption(row, activeColumns) {
  return activeColumns.some((col) => inspectCell(col, row[col]).suspicious);
}

export function sampleSuspiciousValues(columnName, rows, limit = 4) {
  const found = [];
  for (const row of rows) {
    const val = row[columnName];
    const check = inspectCell(columnName, val);
    if (check.suspicious) {
      const display = isMissingValue(val) ? 'NULL' : String(val);
      if (!found.includes(display)) {
        found.push(display);
      }
      if (found.length >= limit) break;
    }
  }
  return found;
}

/**
 * Applies a selected preprocessing operation to a specific column only.
 * Never mutates input rows or columns; returns fresh copies plus summary metrics.
 */
export function applyColumnCleaning({
  rows,
  activeColumns,
  columnName,
  operationId
}) {
  if (!activeColumns.includes(columnName)) {
    return {
      rows: rows.map((r) => ({ ...r })),
      activeColumns: [...activeColumns],
      affectedCells: 0,
      removedRows: 0,
      removedColumns: 0,
      keptColumn: false,
      summary: `Column "${columnName}" has already been dropped.`
    };
  }

  let nextRows = rows.map((r) => ({ ...r }));
  let nextColumns = [...activeColumns];
  let affectedCells = 0;
  let removedRows = 0;
  let removedColumns = 0;
  let keptColumn = false;
  let summary = '';

  if (operationId === 'drop_column') {
    nextColumns = nextColumns.filter((c) => c !== columnName);
    nextRows = nextRows.map((row) => {
      const copy = { ...row };
      delete copy[columnName];
      return copy;
    });
    removedColumns = 1;
    summary = `Dropped column "${columnName}" (${rows.length} cells removed).`;
    return {
      rows: nextRows,
      activeColumns: nextColumns,
      affectedCells,
      removedRows,
      removedColumns,
      keptColumn,
      summary
    };
  }

  if (operationId === 'keep_column') {
    keptColumn = true;
    summary = `Retained column "${columnName}" in active schema.`;
    return {
      rows: nextRows,
      activeColumns: nextColumns,
      affectedCells,
      removedRows,
      removedColumns,
      keptColumn,
      summary
    };
  }

  switch (columnName) {
    case 'age': {
      const validAges = nextRows
        .map((r) => r.age)
        .filter((v) => !isMissingValue(v) && typeof v === 'number');

      if (operationId === 'fill_mean') {
        const meanVal = computeMean(validAges);
        nextRows = nextRows.map((row) => {
          if (isMissingValue(row.age)) {
            affectedCells += 1;
            return { ...row, age: meanVal };
          }
          return row;
        });
        summary = `Imputed ${affectedCells} missing age cell(s) with mean (${meanVal}).`;
      } else if (operationId === 'fill_median') {
        const medianVal = computeMedian(validAges);
        nextRows = nextRows.map((row) => {
          if (isMissingValue(row.age)) {
            affectedCells += 1;
            return { ...row, age: medianVal };
          }
          return row;
        });
        summary = `Imputed ${affectedCells} missing age cell(s) with median (${medianVal}).`;
      } else if (operationId === 'remove_rows') {
        const filtered = nextRows.filter((row) => !isMissingValue(row.age));
        removedRows = nextRows.length - filtered.length;
        affectedCells = removedRows;
        nextRows = filtered;
        summary = `Removed ${removedRows} row(s) with missing age values.`;
      }
      break;
    }

    case 'gender': {
      if (operationId === 'normalize_gender') {
        nextRows = nextRows.map((row) => {
          const normalized = String(row.gender ?? '').trim().toLowerCase();
          let target = row.gender;
          if (normalized === 'male' || normalized === 'm') target = 'Male';
          else if (normalized === 'female' || normalized === 'f') target = 'Female';
          if (target !== row.gender) {
            affectedCells += 1;
          }
          return { ...row, gender: target };
        });
        summary = `Normalized ${affectedCells} gender cell(s) to Title Case (Male/Female).`;
      }
      break;
    }

    case 'study_hours': {
      const validHours = nextRows
        .map((r) => r.study_hours)
        .filter((v) => !isMissingValue(v) && typeof v === 'number' && v >= 0);

      if (operationId === 'replace_negative_median') {
        const medianHours = computeMedian(validHours);
        nextRows = nextRows.map((row) => {
          if (typeof row.study_hours === 'number' && row.study_hours < 0) {
            affectedCells += 1;
            return { ...row, study_hours: medianHours };
          }
          return row;
        });
        summary = `Replaced ${affectedCells} negative study_hours value(s) with valid median (${medianHours}).`;
      } else if (operationId === 'remove_negative_rows') {
        const filtered = nextRows.filter(
          (row) => !(typeof row.study_hours === 'number' && row.study_hours < 0)
        );
        removedRows = nextRows.length - filtered.length;
        affectedCells = removedRows;
        nextRows = filtered;
        summary = `Removed ${removedRows} row(s) containing negative study_hours.`;
      }
      break;
    }

    case 'attendance_pct': {
      if (operationId === 'cap_bounds') {
        nextRows = nextRows.map((row) => {
          const val = row.attendance_pct;
          if (typeof val === 'number') {
            if (val < 0) {
              affectedCells += 1;
              return { ...row, attendance_pct: 0 };
            }
            if (val > 100) {
              affectedCells += 1;
              return { ...row, attendance_pct: 100 };
            }
          }
          return row;
        });
        summary = `Capped ${affectedCells} out-of-range attendance_pct cell(s) to [0, 100].`;
      } else if (operationId === 'remove_out_of_range_rows') {
        const filtered = nextRows.filter(
          (row) =>
            typeof row.attendance_pct === 'number' &&
            row.attendance_pct >= 0 &&
            row.attendance_pct <= 100
        );
        removedRows = nextRows.length - filtered.length;
        affectedCells = removedRows;
        nextRows = filtered;
        summary = `Removed ${removedRows} row(s) with attendance_pct outside 0–100.`;
      }
      break;
    }

    case 'internet_access': {
      nextRows = nextRows.map((row) => {
        const raw = String(row.internet_access ?? '').trim();
        const lower = raw.toLowerCase();
        let nextVal = raw;

        if (operationId === 'standardize_yes' || operationId === 'standardize_all') {
          if (lower === 'yes' || lower === 'y') nextVal = 'Yes';
        }
        if (operationId === 'standardize_no' || operationId === 'standardize_all') {
          if (lower === 'no' || lower === 'n') nextVal = 'No';
        }

        if (nextVal !== row.internet_access) {
          affectedCells += 1;
        }
        return { ...row, internet_access: nextVal };
      });
      summary = `Standardized ${affectedCells} internet_access cell(s).`;
      break;
    }

    case 'exam_date': {
      if (operationId === 'standardize_iso_date') {
        nextRows = nextRows.map((row) => {
          const iso = parseToIsoDate(row.exam_date);
          if (iso && iso !== row.exam_date) {
            affectedCells += 1;
            return { ...row, exam_date: iso };
          }
          return row;
        });
        summary = `Converted ${affectedCells} exam_date cell(s) to YYYY-MM-DD.`;
      }
      break;
    }

    default:
      break;
  }

  return {
    rows: nextRows,
    activeColumns: nextColumns,
    affectedCells,
    removedRows,
    removedColumns,
    keptColumn,
    summary
  };
}
