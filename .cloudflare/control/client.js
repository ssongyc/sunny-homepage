const form = document.querySelector('#notice-form');
const fields = form.elements;
const editor = document.querySelector('#editor');
const statusLine = document.querySelector('output');
const noticeStatus = document.querySelector('#notice-status');
const games = document.querySelector('.games');
function gameAtLocation() {
  return Array.from(games.children).find(game => game.dataset.path === location.pathname) ?? games.firstElementChild;
}

let selected = gameAtLocation();
for (const game of games.children) game.setAttribute('aria-pressed', String(game === selected));
document.title = selected.textContent + ' | Sunny Innovation Lab';
const drafts = new Map();
games.hidden = false;
document.querySelector('#version-options').hidden = false;
document.querySelector('h1').hidden = true;
for (const row of form.querySelectorAll('[data-preview]')) row.hidden = false;
let saved;
const languages = { ko: '한국어', en: 'English', ja: '日本語', zhHans: '简体中文',
  zhHant: '繁體中文', fr: 'Français', es: 'Español', de: 'Deutsch' };
const translations = {};
for (const section of sections()) {
  section.message.hidden = true;
  section.message.readOnly = true;
  const group = document.createElement('div');
  section.message.after(group);
  translations[section.id] = {};
  for (const [key, name] of Object.entries(languages)) {
    const label = document.createElement('label');
    const area = document.createElement('textarea');
    area.rows = 2;
    area.maxLength = section.id === 'main' ? 80 : 240;
    area.placeholder = section.id === 'main' ? '최대 80자 · 2줄' : '최대 240자 · 4줄';
    label.append(name, area);
    group.append(label);
    translations[section.id][key] = area;
  }
  if (section.id === 'result') {
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = '메인 문구 8개를 결과창으로 복사';
    copy.onclick = () => {
      for (const key of Object.keys(languages)) translations.result[key].value = translations.main[key].value;
      renderOptions();
    };
    group.prepend(copy);
  }
}

function localized(section) {
  return Object.fromEntries(Object.entries(translations[section.id]).map(([key, area]) => [key, area.value]));
}

function sections() {
  return [
    { id: 'main', enabled: fields.enabled, message: fields.message, mode: fields.mode,
      range: [fields.start, fields.end], rangeOnce: [fields.onceStart, fields.onceEnd] },
    { id: 'result', enabled: fields.resultEnabled, message: fields.result, mode: fields.resultMode,
      range: [fields.resultStart, fields.resultEnd], rangeOnce: [fields.resultOnceStart, fields.resultOnceEnd] }
  ];
}

function renderOptions() {
  fields.latest.required = fields.version.value !== 'all';
  fields.latest.disabled = !fields.latest.required;
  fields.publish.disabled = true;
  for (const section of sections()) {
    const text = Object.values(localized(section)).join('');
    const available = section.enabled.value === 'yes' && text.trim();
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
  return { messages: localized(section), enabled: section.enabled.value === 'yes',
    mode, start: start?.value ?? '', end: end?.value ?? '' };
}

function restore(local) {
  form.reset();
  fields.latest.value = local?.latest ?? saved.latest ?? '';
  fields.version.value = local?.version ?? saved.version ?? 'all';
  for (const section of sections()) {
    const slot = section.id === 'main' ? saved : saved.result;
    // Keep untagged drafts available for manual copying without guessing a language.
    section.message.value = slot?.legacyDraft ?? (!slot?.draft?.messages ? slot?.draft?.message ?? '' : '');
    section.message.hidden = !section.message.value;
    const draft = local?.[section.id] ?? slot?.draft;
    if (draft) {
      section.enabled.value = draft.enabled ? 'yes' : 'no';
      for (const [key, area] of Object.entries(translations[section.id])) area.value = draft.messages?.[key] ?? '';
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
      action, revision: saved.revision, latest: fields.latest.value, version: fields.version.value,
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
    // History navigation can occur while the current game's request is pending.
    if (gameAtLocation() !== selected) selectGame(gameAtLocation());
  }
}

function selectGame(game) {
  if (selected === game && saved) return;
  if (saved) drafts.set(selected, { latest: fields.latest.value, version: fields.version.value,
    main: readSection(sections()[0]), result: readSection(sections()[1]) });
  selected.setAttribute('aria-pressed', 'false');
  selected = game;
  selected.setAttribute('aria-pressed', 'true');
  document.title = game.textContent + ' | Sunny Innovation Lab';
  saved = null;
  noticeStatus.hidden = true;
  form.reset();
  renderOptions();
  for (const previous of form.querySelectorAll('.previous')) previous.hidden = true;
  sync();
}

for (const game of games.children) {
  game.addEventListener('click', () => {
    if (location.pathname !== game.dataset.path) history.pushState(null, '', game.dataset.path);
    selectGame(game);
  });
}

window.addEventListener('popstate', () => {
  const game = gameAtLocation();
  if (game !== selected && !game.disabled) selectGame(game);
});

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
