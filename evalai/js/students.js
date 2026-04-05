/* ── students.js — add / remove student answer fields ── */

let studentCount = 0;

/**
 * Appends a new student textarea to #studentEntries.
 * @param {string} prefill  — optional pre-filled answer text
 */
function addStudent(prefill = '') {
  studentCount++;
  const idx = studentCount;

  const wrap = document.createElement('div');
  wrap.className = 'student-entry';
  wrap.id = `student-wrap-${idx}`;

  wrap.innerHTML = `
    <div class="se-header">
      <span class="se-label">Student ${idx}</span>
      ${idx > 1
        ? `<button class="remove-btn" onclick="removeStudent(${idx})">✕ Remove</button>`
        : ''}
    </div>
    <textarea
      rows="3"
      id="sa-${idx}"
      placeholder="Enter student ${idx}'s answer here..."
    >${escHtml(prefill)}</textarea>
  `;

  document.getElementById('studentEntries').appendChild(wrap);
}

/**
 * Removes the student entry with the given index.
 * @param {number} idx
 */
function removeStudent(idx) {
  const el = document.getElementById(`student-wrap-${idx}`);
  if (el) el.remove();
}

/**
 * Collects all non-empty student answers from the DOM.
 * @returns {{ id: number, text: string }[]}
 */
function getStudents() {
  const results = [];
  document.getElementById('studentEntries')
    .querySelectorAll('textarea')
    .forEach((ta, i) => {
      const text = ta.value.trim();
      if (text) results.push({ id: i + 1, text });
    });
  return results;
}

/**
 * Clears all student entries and resets the counter.
 */
function clearStudents() {
  document.getElementById('studentEntries').innerHTML = '';
  studentCount = 0;
}
