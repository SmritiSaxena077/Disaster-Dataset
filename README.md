# DATASET DISASTER

An interactive data-cleaning and machine-learning event challenge built with **React + Vite + Tailwind CSS + Node.js**. Participants diagnose a corrupted 30-record student performance dataset, clean all 8 affected columns, pass real validation, train a classification model (`PASS`/`FAIL`), and receive an automatic score out of **100 marks**.

---

## 1. Quick Start

```bash
npm install
npm test        # Run all unit, UI, and backend API tests
npm run build   # Build production frontend into dist/
npm start       # Launch full-stack app + APIs at http://localhost:3000
```

For Vite hot-reload development alongside the backend:
```bash
npm start       # Terminal 1 (API server on :3000)
npm run dev     # Terminal 2 (Vite dev server proxying /api -> :3000)
```

---

## 2. Five-Step Challenge Flow

1. **Start Challenge** — Introduces difficulty (`Medium`), dataset (`Student Performance`, `30` records, `10` columns), and available tokens.
2. **Inspect Dataset** — Interactive 30 × 10 table highlighting suspicious/corrupted values in red/orange with search and `Suspicious Only` filter.
3. **Clean Dataset** — Exactly **8 cleaning cards** (no cards for clean `student_id` and `previous_score`):
   - `age`: Fill missing values with mean / median, or remove rows.
   - `gender`: Standardize capitalization and labels (`Male` / `Female`).
   - `study_hours`: Replace negative values with median, or remove invalid rows.
   - `attendance_pct`: Cap values between `0` and `100`, or remove invalid rows.
   - `internet_access`: Standardize `Yes` / `No` labels.
   - `exam_date`: Convert mixed date formats into `YYYY-MM-DD`.
   - `city` & `remarks`: Remove or keep irrelevant columns.
4. **Train Model** — Unlocks only after actual dataset validation passes. Supports **Decision Tree**, **Random Forest**, and **Logistic Regression** on a deterministic `PASS`/`FAIL` classification task (`result = PASS if previous_score >= 75 else FAIL`, separated from input features $X$, with `student_id`, `remarks`, `exam_date`, `previous_score`, and `result` excluded, fixed 70/30 split, seed `42`).
5. **Evaluate Model & Get Score** — Displays **Accuracy**, **Precision**, **Recall**, **F1-score**, **Confusion Matrix** (`TP`, `TN`, `FP`, `FN`), test-set predictions, and the **100-Mark Breakdown**.

---

## 3. Automatic 100-Mark Scoring Rubric

Configured in `src/data/challengeConfig.js` and computed in `src/services/scoringService.js`:

- **A. Data Preprocessing (40 marks)**: `5` marks per validated impure column (`8 × 5 = 40`).
- **B. Model Performance (40 marks)** on held-out test data:
  `(Accuracy × 15) + (Precision × 5) + (Recall × 5) + (F1-score × 15)`
- **C. Data Handling & Completion (20 marks)**:
  - Avoiding unnecessary row deletion: `5`
  - Avoiding unnecessary column deletion: `5`
  - Completing the challenge successfully: `5`
  - Completing within the configured time limit (`20 min`): `5`

---

## 4. Token System & Multiple Attempts

- Opening the challenge and cleaning columns cost **0 tokens**.
- Each accepted `TRAIN MODEL` attempt deducts **1 token** atomically (`attemptId` idempotency prevents double deduction from repeated clicks).
- When balance reaches `0`, training is disabled with: `"Not enough tokens. Please contact the event organiser."`
- Attempt history tracks `Attempt | Model | Tokens Used | Score`, retaining the highest valid score as the leaderboard score.

---

## 5. Portal Integration

Mount `<DatasetDisasterApp />` from `src/App.jsx`:

```jsx
<DatasetDisasterApp
  participant={{ participantId: user.id, initialTokens: user.tokens }}
  configOverrides={{
    portal: {
      mode: 'portal',
      apiBaseUrl: '/api',
      returnRoute: '/portal'
    }
  }}
  onEvaluationComplete={(payload) => {
    // { participantId, modelName, preprocessingOperations, validationResults,
    //   metrics, scoreBreakdown, finalScore, tokenBalance, attemptNumber }
  }}
  onReturnToPortal={(summary) => navigate(summary.route)}
/>
```
