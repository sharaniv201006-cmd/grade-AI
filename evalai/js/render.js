/* ── render.js — turns AI JSON into beautiful result cards ── */

/**
 * Renders all result cards into #resultsSection.
 * @param {object[]} results  — parsed array from AI
 * @param {number}   maxScore
 */
function renderResults(results, maxScore) {
  const sec = document.getElementById('resultsSection');
  sec.innerHTML = '<h2 class="results-title">📋 Evaluation Results</h2>';

  results.forEach((r, idx) => {
    const score  = parseFloat(r.score)     || 0;
    const sim    = parseInt(r.similarity)  || 0;
    const pct    = Math.round((score / maxScore) * 100);

    /* Colour theme per score band */
    const isGood = score >= maxScore * 0.75;
    const isMid  = score >= maxScore * 0.45;

    const gradeColor  = isGood ? 'var(--green)'  : isMid ? 'var(--yellow)'           : 'var(--red)';
    const gradeBg     = isGood ? 'rgba(34,197,94,0.12)' : isMid ? 'rgba(245,158,11,0.12)' : 'rgba(239,68,68,0.12)';
    const gradeBorder = isGood ? 'rgba(34,197,94,0.3)'  : isMid ? 'rgba(245,158,11,0.3)'  : 'rgba(239,68,68,0.3)';
    const gradeLabel  = isGood ? '✦ Excellent'          : isMid ? '~ Satisfactory'         : '✗ Needs Work';
    const ringColor   = isGood ? '#22c55e'               : isMid ? '#f59e0b'                : '#ef4444';

    /* SVG ring maths */
    const R    = 32;
    const circ = +(2 * Math.PI * R).toFixed(2);
    const off  = +(circ - (pct / 100) * circ).toFixed(2);

    const card = document.createElement('div');
    card.className = 'result-card';
    card.style.animationDelay = `${idx * 0.12}s`;

    card.innerHTML = `
      <!-- Header: name / verdict vs score ring -->
      <div class="result-header">
        <div>
          <div class="student-name">Student ${escHtml(String(r.studentId))}</div>
          <div class="student-summary">${escHtml(r.summary || '')}</div>
          <span class="grade-badge"
            style="background:${gradeBg};color:${gradeColor};border:1px solid ${gradeBorder}">
            ${gradeLabel}
          </span>
        </div>

        <div class="score-ring-wrap">
          <!-- Circular score indicator -->
          <div class="score-ring">
            <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
              <circle class="ring-bg" cx="40" cy="40" r="${R}"
                stroke-dasharray="${circ}" stroke-dashoffset="0"/>
              <circle class="ring-fill" cx="40" cy="40" r="${R}"
                stroke="${ringColor}" fill="none" stroke-width="6" stroke-linecap="round"
                stroke-dasharray="${circ}" stroke-dashoffset="${off}"/>
            </svg>
            <div class="score-text">
              <div class="score-num" style="color:${gradeColor}">${score.toFixed(1)}</div>
              <div class="score-denom">/ ${maxScore}</div>
            </div>
          </div>

          <!-- Similarity + download -->
          <div class="score-meta">
            <div class="sim-label">
              Embedding similarity (TF–IDF cosine): <strong style="color:var(--text)">${sim}%</strong>
            </div>
            <div class="sim-bar">
              <div class="sim-fill" style="width:${sim}%"></div>
            </div>
            <button class="download-btn"
              onclick="downloadReport(
                ${r.studentId}, ${score}, ${maxScore},
                '${encodeURIComponent(r.summary || '')}',
                '${encodeURIComponent(JSON.stringify(r))}'
              )">
              ↓ Export Report
            </button>
          </div>
        </div>
      </div>

      <!-- Feedback grid: correct / missing / incorrect -->
      <div class="feedback-grid">
        <div class="fb-box correct">
          <h4>✅ What is Correct</h4>
          <ul>${listItems(r.correct, '—')}</ul>
        </div>
        <div class="fb-box missing">
          <h4>⚠️ What is Missing</h4>
          <ul>${listItems(r.missing, '—')}</ul>
        </div>
        <div class="fb-box incorrect">
          <h4>❌ What is Incorrect</h4>
          <ul>${listItems(r.incorrect, 'Nothing explicitly incorrect.')}</ul>
        </div>
      </div>

      <!-- Improvement suggestion (rule-based, local) -->
      <div class="suggestion-box">
        <h4>💡 Improvement Tip</h4>
        <p>${escHtml(r.suggestion || '')}</p>
      </div>

      <!-- Keyword analysis -->
      <div class="kw-section">
        <div class="kw-section-label">Keyword Analysis</div>
        <div class="keywords-row">
          ${(r.matchedKeywords || []).map(k => `<span class="kw match">✓ ${escHtml(k)}</span>`).join('')}
          ${(r.missedKeywords  || []).map(k => `<span class="kw miss">✗ ${escHtml(k)}</span>`).join('')}
        </div>
      </div>

      <!-- Expandable full breakdown -->
      <div class="expand-row">
        <button class="expand-btn" onclick="toggleExpand(this)">Show full analysis ▼</button>
      </div>
      <div class="expanded-detail">
        <p>
          <strong>Score:</strong> ${score.toFixed(1)} / ${maxScore} (${pct}%)<br>
          <strong>Embedding similarity (TF–IDF cosine, 0–100):</strong> ${sim}%<br>
          ${r.metrics ? `<strong>Keyword coverage:</strong> ${Math.round((r.metrics.keywordCoverage || 0) * 100)}% · <strong>Length balance:</strong> ${(r.metrics.lengthBalance || 0).toFixed(2)}<br><strong>Metric blend:</strong> ${Math.round((r.metrics.weights?.cosine || 0.52) * 100)}% cosine + ${Math.round((r.metrics.weights?.keywords || 0.33) * 100)}% keywords + ${Math.round((r.metrics.weights?.length || 0.15) * 100)}% length<br>` : ''}
          <strong>Grading mode:</strong> ${gradeMode.charAt(0).toUpperCase() + gradeMode.slice(1)}<br>
          <strong>Keywords matched:</strong>
            ${(r.matchedKeywords || []).length} /
            ${(r.matchedKeywords || []).length + (r.missedKeywords || []).length}<br>
          <strong>Verdict:</strong> ${escHtml(r.summary || '')}
        </p>
        ${(r.augmentedRubric && r.augmentedRubric.length) ? `<div class="aug-rubric-block"><strong>Augmented rubric (from reference)</strong><ul>${r.augmentedRubric.map(b => `<li>${escHtml(b)}</li>`).join('')}</ul></div>` : ''}
      </div>
    `;

    sec.appendChild(card);
  });

  /* Smooth scroll to results */
  sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ── Expand / collapse detail ── */
function toggleExpand(btn) {
  const detail = btn.closest('.result-card').querySelector('.expanded-detail');
  const open   = detail.classList.toggle('open');
  btn.textContent = open ? 'Hide full analysis ▲' : 'Show full analysis ▼';
}

/* ── Download plain-text report ── */
function downloadReport(studentId, score, maxScore, summEnc, dataEnc) {
  const summary = decodeURIComponent(summEnc);
  let r = {};
  try { r = JSON.parse(decodeURIComponent(dataEnc)); } catch (_) { /* ignore */ }

  const lines = [
    '═══════════════════════════════════════════',
    '         EvalAI — Exam Evaluation Report   ',
    '═══════════════════════════════════════════',
    `Student ID  : ${studentId}`,
    `Score       : ${score} / ${maxScore}  (${Math.round(score / maxScore * 100)}%)`,
    `Similarity (TF–IDF) : ${r.similarity || 'N/A'}%`,
    r.metrics
      ? `Keyword coverage : ${Math.round((r.metrics.keywordCoverage || 0) * 100)}%`
      : '',
    r.metrics
      ? `Length balance   : ${(r.metrics.lengthBalance || 0).toFixed(3)}`
      : '',
    `Mode        : ${gradeMode}`,
    `Date        : ${new Date().toLocaleString()}`,
    '',
    'VERDICT',
    '───────',
    summary,
    '',
    'CORRECT POINTS',
    '──────────────',
    ...(r.correct  || []).map(c => `  • ${c}`),
    '',
    'MISSING POINTS',
    '──────────────',
    ...(r.missing  || []).map(m => `  • ${m}`),
    '',
    'INCORRECT POINTS',
    '────────────────',
    ...(r.incorrect || []).map(x => `  • ${x}`),
    '',
    'IMPROVEMENT TIP',
    '───────────────',
    r.suggestion || '',
    '',
    ...(r.augmentedRubric && r.augmentedRubric.length
      ? [
          'AUGMENTED RUBRIC (REFERENCE)',
          '────────────────────────────',
          ...r.augmentedRubric.map(b => `  • ${b}`),
          '',
        ]
      : []),
    'KEYWORD ANALYSIS',
    '────────────────',
    `  Matched : ${(r.matchedKeywords || []).join(', ') || 'none'}`,
    `  Missed  : ${(r.missedKeywords  || []).join(', ') || 'none'}`,
    '',
    '═══════════════════════════════════════════',
    '        Generated by EvalAI · evalai.app   ',
    '═══════════════════════════════════════════',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = `evalai-student-${studentId}-report.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ── Utility: build <li> list from an array ── */
function listItems(arr, fallback) {
  if (!arr || !arr.length) return `<li>${escHtml(fallback)}</li>`;
  return arr.map(item => `<li>${escHtml(item)}</li>`).join('');
}
