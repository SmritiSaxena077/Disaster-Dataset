import { isMissingValue, isStrictIsoDate } from './cleaningService.js';

/**
 * Validates a single column strictly against the ACTUAL current dataset state
 * and configurable challenge rules (never trusts manual UI flags).
 */
export function validateColumn(columnConfig, rows, activeColumns, columnDecisions = {}) {
  const colName = columnConfig.name;
  const isPresent = activeColumns.includes(colName);

  // Relevance-based columns (city, remarks)
  if (colName === 'city' || colName === 'remarks') {
    const rule = columnConfig.relevanceRule || 'must_drop';
    const hasExplicitDecision = Boolean(columnDecisions[colName]);

    if (rule === 'must_drop') {
      const passed = !isPresent;
      return {
        column: colName,
        checkName: `${colName} feature relevance`,
        expectedCondition: 'Column removed (distractor / non-predictive)',
        actualResult: isPresent ? `Present (${rows.length} values)` : 'Removed from dataset',
        passed,
        status: passed ? 'PASS' : 'FAIL',
        issueCount: isPresent ? 1 : 0,
        explanation: passed
          ? `Irrelevant column "${colName}" has been cleanly dropped.`
          : `Column "${colName}" is configured as irrelevant and must be dropped.`
      };
    }

    if (rule === 'must_keep') {
      const passed = isPresent && hasExplicitDecision;
      return {
        column: colName,
        checkName: `${colName} feature retention`,
        expectedCondition: 'Column retained and confirmed for modelling',
        actualResult: !isPresent
          ? 'Dropped (violates retention rule)'
          : hasExplicitDecision
            ? `Retained (${rows.length} values)`
            : 'Present (awaiting decision)',
        passed,
        status: passed ? 'PASS' : 'FAIL',
        issueCount: passed ? 0 : 1,
        explanation: !isPresent
          ? `Challenge rule requires keeping "${colName}", but it was dropped.`
          : hasExplicitDecision
            ? `Column "${colName}" retained in accordance with challenge rules.`
            : `Select an action for "${colName}" to confirm whether to keep it.`
      };
    }

    // 'optional': either keeping or dropping is valid once the participant explicitly decides
    const passed = hasExplicitDecision || !isPresent;
    return {
      column: colName,
      checkName: `${colName} optional feature review`,
      expectedCondition: 'Participant reviewed (keep or drop permitted)',
      actualResult: !isPresent
        ? 'Dropped'
        : hasExplicitDecision
          ? `Retained (${rows.length} values)`
          : 'Unreviewed',
      passed,
      status: passed ? 'PASS' : 'FAIL',
      issueCount: passed ? 0 : 1,
      explanation: passed
        ? `Column "${colName}" decision recorded (${isPresent ? 'kept' : 'dropped'}).`
        : `Review "${colName}" and apply either Keep or Remove.`
    };
  }

  // Standard feature columns: check if dropped first
  if (!isPresent) {
    const allowDrop = Boolean(columnConfig.allowDrop);
    return {
      column: colName,
      checkName: `${colName} integrity check`,
      expectedCondition: allowDrop ? 'Valid values or permitted drop' : 'Column retained with clean values',
      actualResult: 'Column dropped',
      passed: allowDrop,
      status: allowDrop ? 'PASS' : 'FAIL',
      issueCount: allowDrop ? 0 : 1,
      explanation: allowDrop
        ? `Column "${colName}" dropped (permitted by rules).`
        : `Dropping essential column "${colName}" is not permitted. Undo or reset to restore it.`
    };
  }

  switch (colName) {
    case 'age': {
      const invalidCount = rows.filter(
        (r) => isMissingValue(r.age) || typeof r.age !== 'number' || r.age <= 0
      ).length;
      const passed = invalidCount === 0 && rows.length > 0;
      return {
        column: colName,
        checkName: 'age completeness',
        expectedCondition: 'No NULL or missing values',
        actualResult: invalidCount === 0 ? `All ${rows.length} values valid` : `${invalidCount} missing/null value(s)`,
        passed,
        status: passed ? 'PASS' : 'FAIL',
        issueCount: invalidCount,
        explanation: passed
          ? 'All age entries are populated with valid numbers.'
          : `${invalidCount} record(s) still have missing/invalid age values.`
      };
    }

    case 'gender': {
      const allowed = columnConfig.allowedValues || ['Male', 'Female'];
      const invalidValues = rows
        .map((r) => r.gender)
        .filter((v) => !allowed.includes(v));
      const passed = invalidValues.length === 0 && rows.length > 0;
      return {
        column: colName,
        checkName: 'gender label standardization',
        expectedCondition: `Values strictly in {${allowed.join(', ')}}`,
        actualResult: passed
          ? `All ${rows.length} values standardized`
          : `${invalidValues.length} non-standard value(s) (${[...new Set(invalidValues)].slice(0, 3).join(', ')})`,
        passed,
        status: passed ? 'PASS' : 'FAIL',
        issueCount: invalidValues.length,
        explanation: passed
          ? `All gender values match canonical labels (${allowed.join('/')}).`
          : `${invalidValues.length} record(s) have inconsistent gender capitalization or labels.`
      };
    }

    case 'study_hours': {
      const invalidCount = rows.filter(
        (r) => isMissingValue(r.study_hours) || typeof r.study_hours !== 'number' || r.study_hours < 0
      ).length;
      const passed = invalidCount === 0 && rows.length > 0;
      return {
        column: colName,
        checkName: 'study_hours non-negativity',
        expectedCondition: 'All numeric values >= 0',
        actualResult: passed ? `All ${rows.length} values >= 0` : `${invalidCount} negative/invalid value(s)`,
        passed,
        status: passed ? 'PASS' : 'FAIL',
        issueCount: invalidCount,
        explanation: passed
          ? 'No negative study_hours values remain.'
          : `${invalidCount} record(s) still contain negative or invalid study_hours.`
      };
    }

    case 'attendance_pct': {
      const min = columnConfig.minValid ?? 0;
      const max = columnConfig.maxValid ?? 100;
      const invalidCount = rows.filter(
        (r) =>
          isMissingValue(r.attendance_pct) ||
          typeof r.attendance_pct !== 'number' ||
          r.attendance_pct < min ||
          r.attendance_pct > max
      ).length;
      const passed = invalidCount === 0 && rows.length > 0;
      return {
        column: colName,
        checkName: 'attendance_pct range [0–100]',
        expectedCondition: `Every value within ${min}–${max}`,
        actualResult: passed ? `All ${rows.length} values in [0, 100]` : `${invalidCount} out-of-range value(s)`,
        passed,
        status: passed ? 'PASS' : 'FAIL',
        issueCount: invalidCount,
        explanation: passed
          ? 'All attendance percentages lie strictly within 0–100%.'
          : `${invalidCount} record(s) exceed valid 0–100% bounds.`
      };
    }

    case 'internet_access': {
      const allowed = columnConfig.allowedValues || ['Yes', 'No'];
      const invalidValues = rows
        .map((r) => r.internet_access)
        .filter((v) => !allowed.includes(v));
      const passed = invalidValues.length === 0 && rows.length > 0;
      return {
        column: colName,
        checkName: 'internet_access binary format',
        expectedCondition: `Values strictly in {${allowed.join(', ')}}`,
        actualResult: passed
          ? `All ${rows.length} values standardized`
          : `${invalidValues.length} non-standard value(s) (${[...new Set(invalidValues)].slice(0, 3).join(', ')})`,
        passed,
        status: passed ? 'PASS' : 'FAIL',
        issueCount: invalidValues.length,
        explanation: passed
          ? 'All internet_access entries are normalized to Yes/No.'
          : `${invalidValues.length} record(s) still use unstandardized flags (e.g., Y/N/yes/no).`
      };
    }

    case 'exam_date': {
      const invalidCount = rows.filter((r) => !isStrictIsoDate(r.exam_date)).length;
      const passed = invalidCount === 0 && rows.length > 0;
      return {
        column: colName,
        checkName: 'exam_date ISO-8601 format',
        expectedCondition: 'Every date matches YYYY-MM-DD',
        actualResult: passed ? `All ${rows.length} dates ISO-8601` : `${invalidCount} non-ISO date(s)`,
        passed,
        status: passed ? 'PASS' : 'FAIL',
        issueCount: invalidCount,
        explanation: passed
          ? 'All exam_date values strictly conform to YYYY-MM-DD.'
          : `${invalidCount} record(s) still use non-ISO date formatting.`
      };
    }

    default: {
      return {
        column: colName,
        checkName: `${colName} baseline check`,
        expectedCondition: 'Clean baseline column intact',
        actualResult: isPresent ? `${rows.length} valid values` : 'Missing',
        passed: isPresent,
        status: isPresent ? 'PASS' : 'FAIL',
        issueCount: isPresent ? 0 : 1,
        explanation: isPresent ? 'Clean column verified.' : 'Clean column was unexpectedly removed.'
      };
    }
  }
}

export function validateDataset(config, rows, activeColumns, columnDecisions = {}) {
  const impureColumns = config.columns.filter((c) => c.hasImpurity);
  const checks = impureColumns.map((col) =>
    validateColumn(col, rows, activeColumns, columnDecisions)
  );

  // Also ensure the clean baseline columns were not accidentally lost
  const cleanColumns = config.columns.filter((c) => !c.hasImpurity);
  const cleanIntact = cleanColumns.every((c) => activeColumns.includes(c.name));

  const passedCount = checks.filter((c) => c.passed).length;
  const totalChecks = checks.length;
  const allPassed = passedCount === totalChecks && cleanIntact && rows.length > 0;
  const failedColumns = checks.filter((c) => !c.passed).map((c) => c.column);

  return {
    allPassed,
    cleanIntact,
    passedCount,
    totalChecks,
    checks,
    failedColumns,
    remainingIssues: checks.reduce((acc, c) => acc + c.issueCount, 0)
  };
}

/**
 * Computes card status ('UNRESOLVED' | 'CLEANED' | 'INCORRECT') from live validation + action state.
 */
export function getCleaningCardStatus(columnConfig, validationCheck, operationHistoryForCol) {
  const hasAttempted = operationHistoryForCol.length > 0;
  if (validationCheck?.passed) {
    return 'CLEANED';
  }
  if (hasAttempted) {
    return 'INCORRECT';
  }
  return 'UNRESOLVED';
}
