export const DEFAULT_CHALLENGE_CONFIG = {
  mission: {
    id: 'dataset-disaster-student-perf-01',
    title: 'DATASET DISASTER',
    subtitle: 'Your dataset is corrupted. Clean it, train your model and rescue the AI system!',
    datasetLabel: 'Student Performance',
    datasetName: 'student_performance_corrupted.csv',
    difficulty: 'Medium',
    estimatedDuration: '20 minutes'
  },

  // Configurable 100-mark grading rubric (40 + 40 + 20 = 100)
  scoring: {
    preprocessingPerColumn: 5, // 8 columns × 5 = 40 marks
    modelWeights: {
      accuracy: 15,
      precision: 5,
      recall: 5,
      f1: 15
    }, // max 40 marks
    handling: {
      noUnnecessaryRowLoss: 5,
      noUnnecessaryColumnLoss: 5,
      challengeCompleted: 5,
      withinTimeLimit: 5,
      timeLimitSeconds: 1200 // 20 minutes
    } // max 20 marks
  },

  // Fixed ML settings for fair participant comparison
  ml: {
    defaultModel: 'decision_tree',
    testRatio: 0.3, // 70% train / 30% held-out test
    randomSeed: 42
  },

  // Configurable portal & token rules
  portal: {
    mode: import.meta.env?.VITE_PORTAL_MODE || 'standalone', // 'standalone' | 'portal'
    apiBaseUrl: import.meta.env?.VITE_PORTAL_API_BASE_URL || '',
    returnRoute: import.meta.env?.VITE_PORTAL_RETURN_ROUTE || '/',
    initialMockTokens: Number(import.meta.env?.VITE_INITIAL_TOKENS || 5),
    trainingAttemptTokenCost: Number(import.meta.env?.VITE_TRAINING_TOKEN_COST || 1),
    refundOnPreAcceptFailure: true
  },

  // Exactly 2 clean columns (hasImpurity: false) & 8 impure columns (hasImpurity: true)
  columns: [
    {
      name: 'student_id',
      label: 'student_id',
      hasImpurity: false,
      allowDrop: false
    },
    {
      name: 'age',
      label: 'age',
      hasImpurity: true,
      impurityType: 'Missing values',
      explanation: 'Several student records contain NULL ages that break numerical model pipelines.',
      allowDrop: false,
      operations: [
        {
          id: 'fill_mean',
          label: 'Fill missing values with mean',
          description: 'Replaces NULL ages with the mean age of valid records (preserves all 30 rows).'
        },
        {
          id: 'fill_median',
          label: 'Fill missing values with median',
          description: 'Replaces NULL ages with the median age of valid records (preserves all 30 rows).'
        },
        {
          id: 'remove_rows',
          label: 'Remove rows with missing values',
          description: 'Deletes records where age is NULL. Fixes nulls but loses training rows.'
        }
      ]
    },
    {
      name: 'gender',
      label: 'gender',
      hasImpurity: true,
      impurityType: 'Inconsistent capitalization',
      explanation: 'Mixed casing (male, FEMALE, mAle, FeMaLe) splits categories into duplicate features.',
      allowDrop: false,
      allowedValues: ['Male', 'Female'],
      operations: [
        {
          id: 'normalize_gender',
          label: 'Standardize capitalization and labels',
          description: 'Normalizes all entries into canonical "Male" and "Female" labels.'
        }
      ]
    },
    {
      name: 'study_hours',
      label: 'study_hours',
      hasImpurity: true,
      impurityType: 'Negative value',
      explanation: 'Negative study hours (-2.5, -1.5, -4.0) distort linear weights and feature scaling.',
      allowDrop: false,
      operations: [
        {
          id: 'replace_negative_median',
          label: 'Replace negative values with median',
          description: 'Replaces negative study hours with the median of valid positive values.'
        },
        {
          id: 'remove_negative_rows',
          label: 'Remove invalid rows',
          description: 'Deletes records with negative study_hours. Resolves errors but reduces row count.'
        }
      ]
    },
    {
      name: 'attendance_pct',
      label: 'attendance_pct',
      hasImpurity: true,
      impurityType: 'Invalid value above 100',
      explanation: 'Attendance values exceeding 100% (114, 119, 108) violate percentage limits.',
      allowDrop: false,
      minValid: 0,
      maxValid: 100,
      operations: [
        {
          id: 'cap_bounds',
          label: 'Cap values between 0 and 100',
          description: 'Clamps out-of-range attendance values to [0, 100] without losing rows.'
        },
        {
          id: 'remove_out_of_range_rows',
          label: 'Remove invalid rows',
          description: 'Deletes records with attendance outside 0–100.'
        }
      ]
    },
    {
      name: 'previous_score',
      label: 'previous_score',
      hasImpurity: false,
      allowDrop: false
    },
    {
      name: 'internet_access',
      label: 'internet_access',
      hasImpurity: true,
      impurityType: 'Yes/No/Y/N inconsistency',
      explanation: 'Mixes Yes, No, Y, N, yes, and no instead of uniform binary labels.',
      allowDrop: false,
      allowedValues: ['Yes', 'No'],
      operations: [
        {
          id: 'standardize_all',
          label: 'Standardize Yes/No labels',
          description: 'Converts all Y/yes variants to "Yes" and N/no variants to "No".'
        }
      ]
    },
    {
      name: 'exam_date',
      label: 'exam_date',
      hasImpurity: true,
      impurityType: 'Mixed date formats',
      explanation: 'Combines YYYY-MM-DD, DD/MM/YYYY, MM-DD-YYYY, DD Mon YYYY, and YYYY/MM/DD.',
      allowDrop: false,
      operations: [
        {
          id: 'standardize_iso_date',
          label: 'Convert dates into YYYY-MM-DD format',
          description: 'Parses every date variant into standard ISO-8601 (YYYY-MM-DD) strings.'
        }
      ]
    },
    {
      name: 'city',
      label: 'city',
      hasImpurity: true,
      impurityType: 'Irrelevant feature',
      explanation: 'Geographic city is a high-cardinality distractor that adds noise to small-sample models.',
      relevanceRule: 'must_drop',
      allowDrop: true,
      operations: [
        {
          id: 'drop_column',
          label: 'Remove column',
          description: 'Drops the irrelevant city column from the dataset.'
        },
        {
          id: 'keep_column',
          label: 'Keep column',
          description: 'Retains city in the dataset.'
        }
      ]
    },
    {
      name: 'remarks',
      label: 'remarks',
      hasImpurity: true,
      impurityType: 'Irrelevant text column',
      explanation: 'Free-text notes ("Needs extra coffee", "Forgot pen") cannot be used as predictive features.',
      relevanceRule: 'must_drop',
      allowDrop: true,
      operations: [
        {
          id: 'drop_column',
          label: 'Remove column',
          description: 'Drops the irrelevant remarks free-text column.'
        },
        {
          id: 'keep_column',
          label: 'Keep column',
          description: 'Retains remarks in the dataset.'
        }
      ]
    }
  ]
};

export function createChallengeConfig(overrides = {}) {
  const columnOverrides = overrides.columnRules || {};
  return {
    mission: { ...DEFAULT_CHALLENGE_CONFIG.mission, ...(overrides.mission || {}) },
    scoring: {
      ...DEFAULT_CHALLENGE_CONFIG.scoring,
      ...(overrides.scoring || {}),
      modelWeights: {
        ...DEFAULT_CHALLENGE_CONFIG.scoring.modelWeights,
        ...(overrides.scoring?.modelWeights || {})
      },
      handling: {
        ...DEFAULT_CHALLENGE_CONFIG.scoring.handling,
        ...(overrides.scoring?.handling || {})
      }
    },
    ml: { ...DEFAULT_CHALLENGE_CONFIG.ml, ...(overrides.ml || {}) },
    portal: { ...DEFAULT_CHALLENGE_CONFIG.portal, ...(overrides.portal || {}) },
    columns: DEFAULT_CHALLENGE_CONFIG.columns.map((col) =>
      columnOverrides[col.name] ? { ...col, ...columnOverrides[col.name] } : { ...col }
    )
  };
}
