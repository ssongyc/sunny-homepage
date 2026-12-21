const form = document.querySelector('#notice-form');
const fields = form.elements;
const editor = document.querySelector('#editor');
const statusLine = document.querySelector('output');
const noticeStatus = document.querySelector('#notice-status');
const games = document.querySelector('.games');
let selected = games.querySelector('[aria-pressed="true"]');
const drafts = new Map();
games.hidden = false;
document.querySelector('h1').hidden = true;
for (const row of form.querySelectorAll('[data-preview]')) row.hidden = false;
let saved;

function sections() {
  return [
    { id: 'main', enabled: fields.enabled, message: fields.message, mode: fields.mode,
      range: [fields.start, fields.end], rangeOnce: [fields.onceStart, fields.onceEnd] },
    { id: 'result', enabled: fields.resultEnabled, message: fields.result, mode: fields.resultMode,
      range: [fields.resultStart, fields.resultEnd], rangeOnce: [fields.resultOnceStart, fields.resultOnceEnd] }
  ];
}

function renderOptions() {
  fields.publish.disabled = true;
  for (const section of sections()) {
    const available = section.enabled.value === 'yes' && section.message.value.trim();
    if (available) fields.publish.disabled = false;
    for (const mode of ['range', 'rangeOnce']) {
      const [start, end] = section[mode];
      start.disabled = end.disabled = section.mode.value !== mode;
      start.required = end.required = Boolean(available);
      end.min = available ? start.value : '';
    }
  }
}

function readSection(section) {
  const mode = section.mode.value;
  const [start, end] = section[mode] ?? [];
  return { enabled: section.enabled.value === 'yes', message: section.message.value,
    mode, start: start?.value ?? '', end: end?.value ?? '' };
}

function restore(local) {
  form.reset();
  fields.version.value = local?.version ?? saved.version ?? 'all';
  for (const section of sections()) {
    const slot = section.id === 'main' ? saved : saved.result;
    const draft = local?.[section.id] ?? slot?.draft;
    if (draft) {
      section.enabled.value = draft.enabled ? 'yes' : 'no';
      section.message.value = draft.message;
      section.mode.value = draft.mode;
      if (draft.mode === 'range' || draft.mode === 'rangeOnce') {
        const [start, end] = section[draft.mode];
        start.value = draft.start;
        end.value = draft.end;
      }
    }
    const previous = document.getElementById(section.id + '-previous');
    const text = slot?.lastMessage ?? slot?.published?.message ?? '';
    previous.querySelector('p').textContent = text;
    previous.hidden = !text.trim();
  }
  renderOptions();
}

async function sync(action, label) {
  const options = action ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action, revision: saved.revision, version: fields.version.value,
      ...readSection(sections()[0]), result: readSection(sections()[1])
    })
  } : {};
  editor.disabled = true;
  for (const game of games.children) game.disabled = true;
  statusLine.value = '';
  try {
    const response = await fetch('/control/api/' + selected.dataset.game, options);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    saved = await response.json();
    noticeStatus.textContent = saved.active ? '공지 중 입니다.' : '공지가 없습니다.';
    noticeStatus.hidden = false;
    restore(action ? null : drafts.get(selected));
    drafts.delete(selected);
    if (label) statusLine.value = label + ' ✓';
  } catch (error) {
    statusLine.value = error.message;
  } finally {
    for (const game of games.children) game.disabled = false;
    editor.disabled = !saved;
  }
}

for (const game of games.children) {
  game.addEventListener('click', () => {
    if (selected === game && saved) return;
    if (saved) drafts.set(selected, { version: fields.version.value,
      main: readSection(sections()[0]), result: readSection(sections()[1]) });
    selected.setAttribute('aria-pressed', 'false');
    selected = game;
    selected.setAttribute('aria-pressed', 'true');
    document.title = game.textContent + ' | Sunny Innovation Lab';
    saved = null;
    noticeStatus.hidden = true;
    form.reset();
    for (const previous of form.querySelectorAll('.previous')) previous.hidden = true;
    sync();
  });
}

form.addEventListener('input', () => {
  statusLine.value = '';
  renderOptions();
});
fields.cancel.addEventListener('click', () => {
  statusLine.value = '';
  restore();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!editor.disabled && event.submitter) {
    sync(event.submitter.value, event.submitter.textContent);
  }
});
sync();
