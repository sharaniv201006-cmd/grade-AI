/* ── localEngine.js — EL-38 local grading (no API keys)
   Embedding-style similarity: TF–IDF vectors + cosine similarity
   Evaluation metrics: combined similarity, keyword coverage, length balance, mode
   Prompt augmentation: rubric bullets + key phrases derived from reference (feeds feedback rules)
   Reference retrieval: golden text comes from UI / reference bank (see referenceBank.js)
*/

const STOPWORDS = new Set(
  ('a an the and or but if in on at to for of as is was are were be been being ' +
    'it its this that these those with from by not no yes so than then there their ' +
    'they them we you he she his her our your my me us do does did doing have has had ' +
    'can could should would will just also only very more most some any each every ' +
    'into about over such when which who what how why all both one two than into').split(/\s+/)
);

function tokenize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1);
}

/** TF–IDF vectors for docs; returns cosine similarity in [0, 1]. */
function tfidfCosineSimilarity(reference, student) {
  const docs = [tokenize(reference), tokenize(student)];
  if (!docs[0].length || !docs[1].length) return 0;

  const df = new Map();
  for (const doc of docs) {
    const seen = new Set(doc);
    for (const t of seen) df.set(t, (df.get(t) || 0) + 1);
  }
  const N = docs.length;
  const idf = new Map();
  for (const [t, d] of df) idf.set(t, Math.log(1 + N / d));

  function vec(tokens) {
    const tf = new Map();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    const v = new Map();
    for (const [t, c] of tf) {
      const w = (1 + Math.log(c)) * (idf.get(t) || 0);
      v.set(t, w);
    }
    return v;
  }

  const va = vec(docs[0]);
  const vb = vec(docs[1]);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const w of va.values()) na += w * w;
  for (const w of vb.values()) nb += w * w;
  const keys = new Set([...va.keys(), ...vb.keys()]);
  for (const k of keys) {
    const x = va.get(k) || 0;
    const y = vb.get(k) || 0;
    dot += x * y;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom > 0 ? Math.min(1, Math.max(0, dot / denom)) : 0;
}

/** Important terms from reference (content words, weighted by frequency). */
function referenceKeyTerms(reference, limit = 14) {
  const tokens = tokenize(reference).filter(t => !STOPWORDS.has(t) && t.length > 2);
  const freq = new Map();
  for (const t of tokens) freq.set(t, (freq.get(t) || 0) + 1);
  return [...freq.entries()]
    .sort((a, b) => b[1] * b[0].length - a[1] * a[0].length)
    .slice(0, limit)
    .map(([w]) => w);
}

function studentTokenSet(student) {
  return new Set(tokenize(student));
}

function keywordCoverage(keyTerms, studentTokens) {
  if (!keyTerms.length) return 1;
  let hit = 0;
  for (const k of keyTerms) {
    if (studentTokens.has(k)) hit++;
  }
  return hit / keyTerms.length;
}

/** Augmented rubric: short bullets from reference sentences (prompt augmentation → structured context). */
function buildAugmentedRubric(reference, maxBullets = 6) {
  const parts = String(reference)
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 24);
  const bullets = parts.slice(0, maxBullets);
  return bullets.length ? bullets : [reference.slice(0, 220) + (reference.length > 220 ? '…' : '')];
}

/** Sentence overlap: which reference ideas show up in the student answer. */
function sentenceAlignment(reference, student) {
  const st = studentTokenSet(student);
  const sentences = String(reference)
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 20);

  const correct = [];
  const missing = [];
  for (const sent of sentences) {
    const words = tokenize(sent).filter(w => !STOPWORDS.has(w) && w.length > 2);
    if (!words.length) continue;
    let hit = 0;
    for (const w of words) if (st.has(w)) hit++;
    const ratio = hit / words.length;
    const shortSent = sent.length > 140 ? sent.slice(0, 137) + '…' : sent;
    if (ratio >= 0.42) correct.push(shortSent);
    else if (ratio >= 0.12) missing.push(`Partially addressed: ${shortSent}`);
    else missing.push(`Not clearly covered: ${shortSent}`);
  }
  if (!correct.length && sentences.length) {
    missing.push('Answer does not yet mirror the main points of the reference.');
  }
  return { correct: correct.slice(0, 6), missing: missing.slice(0, 8) };
}

/** Length balance: very short answers vs reference (evaluation metric). */
function lengthRatioScore(reference, student) {
  const a = tokenize(reference).length;
  const b = tokenize(student).length;
  if (a === 0) return 1;
  const r = b / a;
  if (r >= 0.35 && r <= 1.4) return 1;
  if (r < 0.35) return Math.max(0.35, r / 0.35);
  return Math.max(0.55, 1.4 / r);
}

/**
 * Combine metrics into a single score (0..maxScore).
 * Weights documented for transparency (evaluation metrics).
 */
function computeScore(maxScore, cosine01, kwCov, lenFactor, mode) {
  let combined = 0.52 * cosine01 + 0.33 * kwCov + 0.15 * lenFactor;
  if (mode === 'strict') {
    combined = Math.pow(combined, 1.18);
    combined *= 0.92;
  } else {
    combined = Math.min(1, combined * 1.08 + 0.04);
  }
  const raw = combined * maxScore;
  return Math.max(0, Math.min(maxScore, Math.round(raw * 10) / 10));
}

function buildSummary(cosine01, kwCov, score, maxScore) {
  const pct = Math.round((score / maxScore) * 100);
  if (pct >= 85) {
    return `Strong match to the reference (similarity ~${Math.round(cosine01 * 100)}%, keyword coverage ~${Math.round(kwCov * 100)}%).`;
  }
  if (pct >= 55) {
    return `Moderate alignment: captures part of the golden answer; room to add missing concepts.`;
  }
  return `Limited overlap with the reference; expand on key terms and structure your answer like the model solution.`;
}

function buildSuggestion(cosine01, kwCov, missedKeywords, mode) {
  const miss = (missedKeywords || []).slice(0, 4);
  if (miss.length) {
    return `Work the ideas behind these reference terms into your answer: ${miss.join(', ')}. ${mode === 'strict' ? 'Define each term precisely.' : 'Even brief mentions help show understanding.'}`;
  }
  if (kwCov < 0.5) {
    return 'Reread the question and mirror the main sections of the reference answer (definition → details → examples).';
  }
  if (cosine01 < 0.55) {
    return 'Paraphrase more of the reference’s logic in your own words while keeping technical vocabulary accurate.';
  }
  return 'Polish precision: tighten wording and ensure every major claim in the reference appears in some form.';
}

/**
 * Evaluate one student against the golden reference.
 * @returns {object} shape expected by render.js + metrics / augmentedRubric
 */
function evaluateOneLocal(question, reference, studentText, maxScore, mode) {
  const cosine01 = tfidfCosineSimilarity(reference, studentText);
  const keyTerms = referenceKeyTerms(reference);
  const stTokens = studentTokenSet(studentText);
  const kwCov = keywordCoverage(keyTerms, stTokens);
  const lenFactor = lengthRatioScore(reference, studentText);
  const score = computeScore(maxScore, cosine01, kwCov, lenFactor, mode);
  const similarityPct = Math.round(cosine01 * 100);

  const matchedKeywords = keyTerms.filter(k => stTokens.has(k));
  const missedKeywords = keyTerms.filter(k => !stTokens.has(k));
  const align = sentenceAlignment(reference, studentText);

  const augmentedRubric = buildAugmentedRubric(reference);
  const incorrect = [];
  if (kwCov < 0.25 && cosine01 < 0.3) {
    incorrect.push('Answer is too thin or off-topic compared to the reference — verify you answered the exact question asked.');
  }

  return {
    studentId: 0,
    score,
    maxScore,
    similarity: similarityPct,
    summary: buildSummary(cosine01, kwCov, score, maxScore),
    correct: align.correct.length ? align.correct : ['Some vocabulary overlaps the reference; see missing points for gaps.'],
    missing: align.missing.length ? align.missing : ['No major gaps detected versus reference sentences.'],
    incorrect,
    suggestion: buildSuggestion(cosine01, kwCov, missedKeywords, mode),
    matchedKeywords,
    missedKeywords,
    augmentedRubric,
    metrics: {
      tfidfCosine: Math.round(cosine01 * 1000) / 1000,
      keywordCoverage: Math.round(kwCov * 1000) / 1000,
      lengthBalance: Math.round(lenFactor * 1000) / 1000,
      weights: { cosine: 0.52, keywords: 0.33, length: 0.15 },
      mode,
      questionPreview: String(question).slice(0, 120) + (question.length > 120 ? '…' : ''),
    },
  };
}

/**
 * Run full batch evaluation (all students).
 * @param {string} question
 * @param {string} reference  — retrieved golden answer
 * @param {{ id: number, text: string }[]} students
 * @param {number} maxScore
 * @param {string} mode — 'strict' | 'lenient'
 */
function runLocalEvaluation(question, reference, students, maxScore, mode) {
  return students.map((s, i) => {
    const r = evaluateOneLocal(question, reference, s.text, maxScore, mode);
    r.studentId = i + 1;
    return r;
  });
}
