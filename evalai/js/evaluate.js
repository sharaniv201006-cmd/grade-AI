/* ── evaluate.js — core evaluation logic ── */

let gradeMode = 'strict';

/* Loader cycling messages */
const LOADER_MSGS = [
  'Computing TF–IDF embedding similarity…',
  'Retrieving golden reference & key terms…',
  'Augmenting rubric context from reference…',
  'Applying evaluation metric weights…',
  'Aligning sentences to reference…',
  'Generating qualitative feedback…',
  'Preparing automated report…',
];
let loaderTimer = null;

/* ── Loader helpers ── */
function showLoader() {
  document.getElementById('loader').classList.add('show');
  let mi = 0;
  loaderTimer = setInterval(() => {
    mi = (mi + 1) % LOADER_MSGS.length;
    const sub = document.getElementById('loaderSub');
    sub.style.opacity = '0';
    setTimeout(() => {
      sub.textContent  = LOADER_MSGS[mi];
      sub.style.opacity = '1';
    }, 220);
  }, 1800);
}

function hideLoader() {
  document.getElementById('loader').classList.remove('show');
  clearInterval(loaderTimer);
}

/* ── Main evaluate function (100% local — no API keys) ── */
async function evaluate() {
  const question  = document.getElementById('questionField').value.trim();
  const reference = document.getElementById('referenceField').value.trim();
  const students  = getStudents();
  const maxScore  = parseInt(document.getElementById('maxScoreSelect').value, 10);

  /* Guard: inputs */
  if (!question)        { alert('Please enter the question / topic.'); return; }
  if (!reference)       { alert('Please enter the reference (golden) answer.'); return; }
  if (!students.length) { alert('Please enter at least one student answer.'); return; }

  /* Disable button, show loader */
  const btn = document.getElementById('evalBtn');
  btn.disabled = true;
  document.getElementById('evalBtnText').textContent = 'Evaluating…';
  showLoader();

  const resultsSec = document.getElementById('resultsSection');
  resultsSec.innerHTML = '';

  try {
    await new Promise(r => setTimeout(r, 120));

    const results = runLocalEvaluation(question, reference, students, maxScore, gradeMode);

    hideLoader();
    btn.disabled = false;
    document.getElementById('evalBtnText').textContent = '✦ Evaluate Answers';

    renderResults(results, maxScore);

  } catch (err) {
    hideLoader();
    btn.disabled = false;
    document.getElementById('evalBtnText').textContent = '✦ Evaluate Answers';

    resultsSec.innerHTML = `
      <div class="error-box">
        <strong>⚠ Evaluation Failed</strong>
        ${escHtml(err.message)}
      </div>`;
  }
}
