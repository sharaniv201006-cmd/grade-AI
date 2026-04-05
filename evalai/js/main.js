/* ── main.js — wires up all event listeners & initialises the app ── */

/* ════════════════════════════════════════
   SHARED UTILITIES
   (used across multiple modules)
════════════════════════════════════════ */

/**
 * Escapes a string for safe insertion into HTML.
 * @param {string} str
 * @returns {string}
 */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ════════════════════════════════════════
   EVENT WIRING
════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', function () {

  refreshReferenceBankSelect();
  const rbSel = document.getElementById('referenceBankSelect');
  if (rbSel) rbSel.addEventListener('change', onReferenceBankChange);
  const saveRb = document.getElementById('saveRefBankBtn');
  if (saveRb) {
    saveRb.addEventListener('click', function () {
      const labelIn = document.getElementById('referenceBankLabel');
      saveCurrentToReferenceBank(labelIn ? labelIn.value : '');
      if (labelIn) labelIn.value = '';
    });
  }
  const delRb = document.getElementById('deleteRefBankBtn');
  if (delRb) delRb.addEventListener('click', deleteSelectedReferenceBank);

  /* Hero CTA — scroll to dashboard */
  document.getElementById('tryDemoBtn').addEventListener('click', function () {
    document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
  });

  /* Add student button */
  document.getElementById('addStudentBtn').addEventListener('click', function () {
    addStudent();
  });

  /* Evaluate button */
  document.getElementById('evalBtn').addEventListener('click', evaluate);

  /* Reset button */
  document.getElementById('resetBtn').addEventListener('click', resetAll);

  /* Grading mode toggle */
  document.querySelectorAll('.mode-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      gradeMode = this.dataset.mode;
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
    });
  });

  /* ── Initialise demo data ── */
  initDemo();
});

/* ════════════════════════════════════════
   RESET
════════════════════════════════════════ */
function resetAll() {
  document.getElementById('questionField').value  = '';
  document.getElementById('referenceField').value = '';
  clearStudents();
  addStudent();
  document.getElementById('resultsSection').innerHTML = '';
}

/* ════════════════════════════════════════
   DEMO PREFILL
════════════════════════════════════════ */
function initDemo() {
  /* Start with 2 students */
  addStudent();
  addStudent();

  document.getElementById('questionField').value =
    'What is a process in an operating system?';

  document.getElementById('referenceField').value =
    'A process is a program in execution. It includes the program code, ' +
    'current activity (program counter), and allocated resources such as ' +
    'memory, CPU registers, and file handles. Each process has its own ' +
    'address space and is managed by the OS scheduler.';

  const sa1 = document.getElementById('sa-1');
  if (sa1) {
    sa1.value =
      'A process is an instance of a program that is currently running, ' +
      'including its memory, state, and system resources.';
  }

  const sa2 = document.getElementById('sa-2');
  if (sa2) {
    sa2.value =
      'A process is just a program. It runs on the CPU and uses memory.';
  }
}
