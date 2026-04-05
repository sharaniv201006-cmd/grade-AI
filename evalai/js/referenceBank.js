/* ── referenceBank.js — Reference retrieval (local only, no API keys)
   Stores question + golden answer pairs in localStorage for quick retrieval.
*/

const REF_BANK_KEY = 'evalai_el38_reference_bank';

function getReferenceBank() {
  try {
    const raw = localStorage.getItem(REF_BANK_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function setReferenceBank(entries) {
  localStorage.setItem(REF_BANK_KEY, JSON.stringify(entries));
}

/**
 * Save current question + reference from the dashboard.
 * @param {string} label — short display name
 */
function saveCurrentToReferenceBank(label) {
  const title = (label || '').trim() || `Entry ${new Date().toLocaleString()}`;
  const question = document.getElementById('questionField').value.trim();
  const reference = document.getElementById('referenceField').value.trim();
  if (!question || !reference) {
    alert('Enter both a question and a reference (golden) answer before saving to the bank.');
    return;
  }
  const bank = getReferenceBank();
  bank.unshift({
    id: `rb_${Date.now()}`,
    title,
    question,
    reference,
    savedAt: new Date().toISOString(),
  });
  setReferenceBank(bank.slice(0, 40));
  refreshReferenceBankSelect();
  const sel = document.getElementById('referenceBankSelect');
  if (sel) {
    sel.selectedIndex = 1;
  }
}

function deleteSelectedReferenceBank() {
  const sel = document.getElementById('referenceBankSelect');
  if (!sel || sel.value === '') return;
  const id = sel.value;
  const bank = getReferenceBank().filter(e => e.id !== id);
  setReferenceBank(bank);
  refreshReferenceBankSelect();
}

function loadReferenceBankEntry(id) {
  const entry = getReferenceBank().find(e => e.id === id);
  if (!entry) return;
  document.getElementById('questionField').value = entry.question;
  document.getElementById('referenceField').value = entry.reference;
}

function refreshReferenceBankSelect() {
  const sel = document.getElementById('referenceBankSelect');
  if (!sel) return;
  const current = sel.value;
  const bank = getReferenceBank();
  sel.innerHTML =
    '<option value="">— Load saved reference —</option>' +
    bank
      .map(e => {
        const label = (e.title || 'Untitled').trim() || 'Untitled';
        return `<option value="${escHtml(e.id)}">${escHtml(label)}</option>`;
      })
      .join('');
  if (current && bank.some(e => e.id === current)) sel.value = current;
}

function onReferenceBankChange() {
  const sel = document.getElementById('referenceBankSelect');
  if (!sel || !sel.value) return;
  loadReferenceBankEntry(sel.value);
}
