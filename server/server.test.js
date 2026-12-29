import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAppServer } from './index.js';
import { DATASET_COLUMNS, INITIAL_DATASET, cloneDataset } from '../src/data/dataset.js';
import { applyColumnCleaning } from '../src/services/cleaningService.js';

describe('DATASET DISASTER — Backend API, Atomic Token Deduction & 100-Mark Grading', () => {
  let server;
  let tempDir;

  afterEach(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      server = null;
    }
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
      tempDir = null;
    }
  });

  it('prevents double token deduction for duplicate attemptId and retains highest valid score', async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dd-server-test-'));
    const storePath = path.join(tempDir, 'store.json');
    const fakeDistDir = path.join(tempDir, 'dist');
    fs.mkdirSync(fakeDistDir, { recursive: true });
    fs.writeFileSync(path.join(fakeDistDir, 'index.html'), '<html><body>DATASET DISASTER</body></html>');

    server = createAppServer({ storePath, distDir: fakeDistDir, initialTokens: 3 });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    // Fetch prepared dataset
    const dsRes = await fetch(`${baseUrl}/api/dataset`);
    const dsJson = await dsRes.json();
    expect(dsJson.rows).toHaveLength(INITIAL_DATASET.length);
    expect(dsJson.columns).toEqual(DATASET_COLUMNS);

    // Clean all 8 columns
    let rows = cloneDataset(dsJson.rows);
    let cols = [...dsJson.columns];
    const decisions = {};
    for (const [col, opId] of [
      ['age', 'fill_median'],
      ['gender', 'normalize_gender'],
      ['study_hours', 'replace_negative_median'],
      ['attendance_pct', 'cap_bounds'],
      ['internet_access', 'standardize_all'],
      ['exam_date', 'standardize_iso_date'],
      ['city', 'drop_column'],
      ['remarks', 'drop_column']
    ]) {
      const cleaned = applyColumnCleaning({ rows, activeColumns: cols, columnName: col, operationId: opId });
      rows = cleaned.rows;
      cols = cleaned.activeColumns;
      decisions[col] = opId;
    }

    // Attempt 1 with idempotent attemptId
    const body1 = JSON.stringify({
      participantId: 'pilot-99',
      attemptId: 'att-unique-1',
      rows,
      activeColumns: cols,
      columnDecisions: decisions,
      modelId: 'random_forest',
      elapsedSeconds: 180
    });

    const res1a = await fetch(`${baseUrl}/api/missions/train`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body1
    });
    const json1a = await res1a.json();
    expect(res1a.status).toBe(200);
    expect(json1a.tokenSummary.balance).toBe(2);
    expect(json1a.attemptRecord.score).toBeLessThanOrEqual(100);

    // Repeated click with same attemptId MUST NOT deduct another token
    const res1b = await fetch(`${baseUrl}/api/missions/train`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body1
    });
    const json1b = await res1b.json();
    expect(json1b.tokenSummary.balance).toBe(2);
    expect(json1b.attemptRecord.attemptNumber).toBe(1);

    // Attempt 2 with another model
    const res2 = await fetch(`${baseUrl}/api/missions/train`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        participantId: 'pilot-99',
        attemptId: 'att-unique-2',
        rows,
        activeColumns: cols,
        columnDecisions: decisions,
        modelId: 'logistic_regression',
        elapsedSeconds: 210
      })
    });
    const json2 = await res2.json();
    expect(json2.tokenSummary.balance).toBe(1);
    expect(json2.attemptRecord.attemptNumber).toBe(2);
    expect(json2.tokenSummary.bestScore).toBe(
      Math.max(json1a.attemptRecord.score, json2.attemptRecord.score)
    );
  });
});
