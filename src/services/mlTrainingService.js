import { isMissingValue } from './cleaningService.js';

export const ML_MODELS = [
  {
    id: 'decision_tree',
    name: 'Decision Tree',
    description: 'Interpretable Gini-impurity decision tree (max depth 3) trained on cleaned features.'
  },
  {
    id: 'random_forest',
    name: 'Random Forest',
    description: 'Ensemble of 15 bagged decision trees using seeded bootstrap sampling and feature subsampling.'
  },
  {
    id: 'logistic_regression',
    name: 'Logistic Regression',
    description: 'L2-regularized binary classifier trained via gradient descent on train-fold standardized features.'
  }
];

export const TARGET_RULE = {
  targetColumn: 'result',
  derivedFrom: 'previous_score',
  passThreshold: 75,
  ruleDescription: 'result = PASS if previous_score >= 75 else FAIL (computed from original data and stored separately from X)',
  excludedFromFeatures: ['student_id', 'remarks', 'exam_date', 'previous_score', 'result']
};

export function prepareClassificationSchema(activeColumns) {
  const inputFeatures = activeColumns.filter(
    (col) => !TARGET_RULE.excludedFromFeatures.includes(col)
  );
  return {
    target: TARGET_RULE,
    inputFeatures,
    excludedColumns: activeColumns.filter((col) =>
      TARGET_RULE.excludedFromFeatures.includes(col)
    )
  };
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffleWithSeed(arr, seed) {
  const copy = [...arr];
  const rand = seededRandom(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Deterministic stratified split so all participants are evaluated fairly
 * on the exact same held-out test split logic.
 */
export function stratifiedSplit(records, testRatio = 0.3, seed = 42) {
  const positives = shuffleWithSeed(
    records.filter((r) => r.y === 1),
    seed
  );
  const negatives = shuffleWithSeed(
    records.filter((r) => r.y === 0),
    seed + 7
  );

  const posTestCount = Math.max(1, Math.round(positives.length * testRatio));
  const negTestCount = Math.max(1, Math.round(negatives.length * testRatio));

  const testSet = [
    ...positives.slice(0, posTestCount),
    ...negatives.slice(0, negTestCount)
  ];
  const trainSet = [
    ...positives.slice(posTestCount),
    ...negatives.slice(negTestCount)
  ];

  return {
    trainSet: shuffleWithSeed(trainSet, seed + 13),
    testSet: shuffleWithSeed(testSet, seed + 19)
  };
}

/**
 * Fits numeric Z-score statistics and categorical vocabularies ONLY on trainRows
 * to prevent data leakage into the held-out test set.
 */
function buildLeakFreeEncoder(trainRows, inputFeatures) {
  const numericCols = [];
  const categoricalCols = [];

  for (const col of inputFeatures) {
    const nums = trainRows
      .map((r) => r.raw[col])
      .filter((v) => typeof v === 'number' && !Number.isNaN(v));
    if (nums.length >= trainRows.length * 0.5) {
      numericCols.push(col);
    } else {
      categoricalCols.push(col);
    }
  }

  const numStats = {};
  for (const col of numericCols) {
    const vals = trainRows.map((r) =>
      typeof r.raw[col] === 'number' && !Number.isNaN(r.raw[col]) ? r.raw[col] : 0
    );
    const mean = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
    const variance =
      vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / Math.max(1, vals.length);
    numStats[col] = { mean, std: Math.sqrt(variance) || 1 };
  }

  const catVocab = {};
  for (const col of categoricalCols) {
    const categories = [];
    for (const r of trainRows) {
      const val = isMissingValue(r.raw[col]) ? '__MISSING__' : String(r.raw[col]);
      if (!categories.includes(val)) categories.push(val);
    }
    catVocab[col] = categories.slice(0, 12);
  }

  const featureNames = [
    ...numericCols,
    ...categoricalCols.flatMap((c) => catVocab[c].map((v) => `${c}=${v}`))
  ];

  const transformRow = (row) => {
    const vec = [];
    for (const col of numericCols) {
      const rawVal = row[col];
      const val =
        typeof rawVal === 'number' && !Number.isNaN(rawVal)
          ? rawVal
          : numStats[col].mean;
      vec.push((val - numStats[col].mean) / numStats[col].std);
    }
    for (const col of categoricalCols) {
      const val = isMissingValue(row[col]) ? '__MISSING__' : String(row[col]);
      for (const cat of catVocab[col]) {
        vec.push(val === cat ? 1 : 0);
      }
    }
    return vec;
  };

  return { featureNames, transformRow };
}

function giniImpurity(labels) {
  if (!labels.length) return 0;
  const p1 = labels.filter((y) => y === 1).length / labels.length;
  return 1 - (p1 * p1 + (1 - p1) * (1 - p1));
}

function buildCartTree(X, y, depth = 0, maxDepth = 3, featureSubset = null) {
  const posCount = y.filter((v) => v === 1).length;
  const negCount = y.length - posCount;
  const prob = posCount / Math.max(1, y.length);
  const majority = posCount >= negCount ? 1 : 0;

  if (depth >= maxDepth || posCount === 0 || negCount === 0 || y.length < 4) {
    return { leaf: true, pred: majority, prob };
  }

  const d = X[0]?.length || 0;
  const candidateFeatures = featureSubset || Array.from({ length: d }, (_, i) => i);
  const parentGini = giniImpurity(y);
  let bestGain = 0;
  let bestSplit = null;

  for (const feat of candidateFeatures) {
    const uniqueVals = [...new Set(X.map((row) => row[feat]))].sort((a, b) => a - b);
    for (let i = 0; i < uniqueVals.length - 1; i++) {
      const threshold = (uniqueVals[i] + uniqueVals[i + 1]) / 2;
      const leftIdx = [];
      const rightIdx = [];
      for (let r = 0; r < X.length; r++) {
        if (X[r][feat] <= threshold) leftIdx.push(r);
        else rightIdx.push(r);
      }
      if (!leftIdx.length || !rightIdx.length) continue;

      const leftY = leftIdx.map((idx) => y[idx]);
      const rightY = rightIdx.map((idx) => y[idx]);
      const weighted =
        (leftY.length / y.length) * giniImpurity(leftY) +
        (rightY.length / y.length) * giniImpurity(rightY);
      const gain = parentGini - weighted;
      if (gain > bestGain) {
        bestGain = gain;
        bestSplit = { feat, threshold, leftIdx, rightIdx };
      }
    }
  }

  if (!bestSplit || bestGain <= 1e-6) {
    return { leaf: true, pred: majority, prob };
  }

  return {
    leaf: false,
    feat: bestSplit.feat,
    threshold: bestSplit.threshold,
    left: buildCartTree(
      bestSplit.leftIdx.map((i) => X[i]),
      bestSplit.leftIdx.map((i) => y[i]),
      depth + 1,
      maxDepth,
      featureSubset
    ),
    right: buildCartTree(
      bestSplit.rightIdx.map((i) => X[i]),
      bestSplit.rightIdx.map((i) => y[i]),
      depth + 1,
      maxDepth,
      featureSubset
    )
  };
}

function predictCartNode(node, x) {
  if (node.leaf) return { pred: node.pred, prob: node.prob };
  return x[node.feat] <= node.threshold
    ? predictCartNode(node.left, x)
    : predictCartNode(node.right, x);
}

function trainDecisionTree(XTrain, yTrain) {
  const root = buildCartTree(XTrain, yTrain, 0, 3);
  return (x) => predictCartNode(root, x);
}

function trainRandomForest(XTrain, yTrain, seed = 42, numTrees = 15) {
  const n = XTrain.length;
  const d = XTrain[0]?.length || 0;
  const rand = seededRandom(seed + 101);
  const featureSampleSize = Math.max(1, Math.ceil(Math.sqrt(d)));
  const trees = [];

  for (let t = 0; t < numTrees; t++) {
    const bootX = [];
    const bootY = [];
    for (let i = 0; i < n; i++) {
      const idx = Math.floor(rand() * n);
      bootX.push(XTrain[idx]);
      bootY.push(yTrain[idx]);
    }
    const allFeats = Array.from({ length: d }, (_, idx) => idx);
    for (let i = allFeats.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [allFeats[i], allFeats[j]] = [allFeats[j], allFeats[i]];
    }
    const subset = allFeats.slice(0, featureSampleSize);
    trees.push(buildCartTree(bootX, bootY, 0, 3, subset));
  }

  return (x) => {
    let posVotes = 0;
    for (const tree of trees) {
      posVotes += predictCartNode(tree, x).pred;
    }
    const prob = posVotes / Math.max(1, trees.length);
    return { pred: prob >= 0.5 ? 1 : 0, prob };
  };
}

function sigmoid(z) {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

function trainLogisticRegression(XTrain, yTrain, epochs = 250, lr = 0.25, l2 = 0.01) {
  const n = XTrain.length;
  const d = XTrain[0]?.length || 0;
  const weights = new Array(d).fill(0);
  let bias = 0;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = new Array(d).fill(0);
    let gradB = 0;
    for (let i = 0; i < n; i++) {
      let z = bias;
      for (let j = 0; j < d; j++) z += weights[j] * XTrain[i][j];
      const err = sigmoid(z) - yTrain[i];
      gradB += err;
      for (let j = 0; j < d; j++) gradW[j] += err * XTrain[i][j];
    }
    bias -= (lr * gradB) / Math.max(1, n);
    for (let j = 0; j < d; j++) {
      weights[j] -= lr * (gradW[j] / Math.max(1, n) + l2 * weights[j]);
    }
  }

  return (x) => {
    let z = bias;
    for (let j = 0; j < d; j++) z += weights[j] * x[j];
    const prob = sigmoid(z);
    return { pred: prob >= 0.5 ? 1 : 0, prob };
  };
}

function computeTestMetrics(yTrue, yPred) {
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;

  for (let i = 0; i < yTrue.length; i++) {
    if (yTrue[i] === 1 && yPred[i] === 1) tp += 1;
    else if (yTrue[i] === 0 && yPred[i] === 0) tn += 1;
    else if (yTrue[i] === 0 && yPred[i] === 1) fp += 1;
    else if (yTrue[i] === 1 && yPred[i] === 0) fn += 1;
  }

  const total = tp + tn + fp + fn;
  const accuracy = total > 0 ? (tp + tn) / total : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    confusionMatrix: { tp, tn, fp, fn },
    accuracy: Number(accuracy.toFixed(4)),
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1: Number(f1.toFixed(4))
  };
}

/**
 * Trains the chosen classifier strictly on the train split and evaluates
 * strictly on the held-out test split with a fixed random seed.
 */
export function runModelTraining({
  rows,
  activeColumns,
  modelId = 'decision_tree',
  testRatio = 0.3,
  seed = 42
}) {
  const schema = prepareClassificationSchema(activeColumns);

  // Target column `result` derived deterministically and kept separate from X
  const labeledRecords = rows
    .filter((r) => typeof r[TARGET_RULE.derivedFrom] === 'number')
    .map((r, idx) => ({
      id: r.student_id || `ROW-${idx + 1}`,
      raw: r,
      y: r[TARGET_RULE.derivedFrom] >= TARGET_RULE.passThreshold ? 1 : 0
    }));

  const { trainSet, testSet } = stratifiedSplit(labeledRecords, testRatio, seed);
  const encoder = buildLeakFreeEncoder(trainSet, schema.inputFeatures);

  const XTrain = trainSet.map((r) => encoder.transformRow(r.raw));
  const yTrain = trainSet.map((r) => r.y);
  const XTest = testSet.map((r) => encoder.transformRow(r.raw));
  const yTest = testSet.map((r) => r.y);

  let predictor;
  switch (modelId) {
    case 'random_forest':
      predictor = trainRandomForest(XTrain, yTrain, seed, 15);
      break;
    case 'logistic_regression':
      predictor = trainLogisticRegression(XTrain, yTrain);
      break;
    case 'decision_tree':
    default:
      predictor = trainDecisionTree(XTrain, yTrain);
      break;
  }

  const testOutputs = XTest.map((x) => predictor(x));
  const yPred = testOutputs.map((o) => o.pred);
  const metrics = computeTestMetrics(yTest, yPred);

  const predictions = testSet.map((rec, idx) => {
    const actualLabel = rec.y === 1 ? 'PASS' : 'FAIL';
    const predictedLabel = yPred[idx] === 1 ? 'PASS' : 'FAIL';
    return {
      student_id: rec.id,
      actualLabel,
      predictedLabel,
      correct: actualLabel === predictedLabel
    };
  });

  const correctCount = predictions.filter((p) => p.correct).length;
  const incorrectCount = predictions.length - correctCount;
  const modelMeta = ML_MODELS.find((m) => m.id === modelId) || ML_MODELS[0];

  return {
    modelId: modelMeta.id,
    modelName: modelMeta.name,
    seed,
    testRatio,
    trainCount: trainSet.length,
    testCount: testSet.length,
    inputFeatures: schema.inputFeatures,
    excludedColumns: schema.excludedColumns,
    encodedFeatureCount: encoder.featureNames.length,
    metrics,
    predictions,
    correctCount,
    incorrectCount
  };
}
