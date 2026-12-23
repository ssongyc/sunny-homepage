const template = document.querySelector("#notice-form");
const versionOptions = document.querySelector("#version-options");
const latest = document.querySelector("#latest");
const contentMode = document.querySelector("#content-mode");
const [same, different] = contentMode.querySelectorAll("input");
const columns = document.querySelector("#columns");
const loadStatus = document.createElement("output");
const games = document.querySelector(".games");
function gameAtLocation() {
  return (
    Array.from(games.children).find(
      (game) => game.dataset.path === location.pathname,
    ) ?? games.firstElementChild
  );
}

let selected = gameAtLocation();
for (const game of games.children)
  game.setAttribute("aria-pressed", String(game === selected));
document.title = selected.textContent + " | Sunny Innovation Lab";
const drafts = new Map();
games.hidden = false;
columns.before(versionOptions);
columns.after(loadStatus);
versionOptions.hidden = false;
latest.required = true;
document.querySelector("h1").hidden = true;
let saved;
const languages = {
  ko: "한국어",
  en: "English",
  ja: "日本語",
  zhHans: "简体中文",
  zhHant: "繁體中文",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
};

function scheduleValue(value, isEnd, now) {
  if (!value) {
    const day = new Date(now + 9 * 3600000 + (isEnd ? 3 : 0) * 86400000);
    return day.toISOString().slice(0, 10) + (isEnd ? "T23:59" : "T01:00");
  }
  if (value.length !== 10) return value;
  // Legacy end dates included the entire last day.
  const midnight = Date.parse(value + "T00:00:00Z");
  return new Date(midnight + (isEnd ? 86400000 : 0)).toISOString().slice(0, 16);
}

// Keep the date picker native; the browser's datetime popup cannot order its time columns.
function schedulePicker(date, id) {
  const label = date.parentElement;
  const name = date.getAttribute("aria-label");
  const row = document.createElement("div");
  row.className = "schedule-picker";
  label.replaceWith(row);
  date.type = "date";
  date.max = "9999-12-31";
  const trigger = document.createElement("button");
  trigger.type = "button";
  const popup = document.createElement("div");
  popup.id = id;
  popup.className = "time-options";
  popup.popover = "auto";
  trigger.popoverTargetElement = popup;
  row.append(date, trigger, label.lastChild, popup);

  const pad = (n) => String(n).padStart(2, "0");
  const lists = [
    Array.from({ length: 12 }, (_, i) => pad(i + 1)),
    Array.from({ length: 60 }, (_, i) => pad(i)),
    ["AM", "PM"],
  ];
  const selects = lists.map((values, i) => {
    const select = document.createElement("select");
    select.size = 5;
    select.setAttribute("aria-label", name + " " + ["시", "분", "AM/PM"][i]);
    popup.append(select);
    return select;
  });
  let time;
  function display(value) {
    time = value;
    const [hour, minute] = value.split(":");
    trigger.textContent = pad(Number(hour) % 12 || 12) + ":" + minute +
      (Number(hour) < 12 ? " AM" : " PM");
    trigger.setAttribute("aria-label", name + " " + trigger.textContent);
  }
  popup.addEventListener("beforetoggle", (event) => {
    if (event.newState !== "open") return;
    const selected = trigger.textContent.split(/[: ]/);
    selects.forEach((select, i) => {
      const values = lists[i];
      const first = values.indexOf(selected[i]);
      const ordered = values.slice(first).concat(values.slice(0, first));
      select.replaceChildren(...ordered.map((v) => new Option(v, v)));
      select.selectedIndex = 0;
    });
  });
  popup.addEventListener("toggle", () => {
    if (!popup.matches(":popover-open")) return;
    const box = trigger.getBoundingClientRect();
    popup.style.left = Math.max(0, Math.min(box.left, innerWidth - popup.offsetWidth)) + "px";
    popup.style.top = (box.bottom + popup.offsetHeight <= innerHeight
      ? box.bottom : Math.max(0, box.top - popup.offsetHeight)) + "px";
    for (const select of selects) select.scrollTop = 0;
  });
  popup.addEventListener("input", () => {
    const [hour, minute, period] = selects.map((select) => select.value);
    display(pad(Number(hour) % 12 + (period === "PM" ? 12 : 0)) + ":" + minute);
  });
  return {
    date, trigger,
    get localValue() { return date.value + "T" + time; },
    get value() { return date.value ? date.value + "T" + time : ""; },
    set value(value) {
      const [day, clock] = value.split("T");
      date.value = day;
      display(clock);
    },
  };
}

const fontPalette = new Map([
  ["#e53935", "빨강"], ["#ff8000", "주황"], ["#16833c", "초록"],
  ["#303f9f", "남색"], ["#8e24aa", "보라"],
  ["#424242", "어두운 회색"], ["#808080", "회색"], ["#d3d3d3", "밝은 회색"],
  ["#ffffff", "흰색"], ["#000000", "검은색"],
  ["#fff59d", "연한 노랑"], ["#ffff00", "노랑"], ["#f9b900", "진한 노랑"],
  ["#90caf9", "연한 파랑"], ["#1565ff", "파랑"], ["#003b8e", "진한 파랑"],
]);

const boxPalette = new Map(
  Array.from(fontPalette, ([value, name]) =>
    value === "#303f9f" ? ["#a0968b", "#A0968B"] : [value, name],
  ),
);

function paletteFor(group) {
  return group.querySelector('input[value="none"]') ? boxPalette : fontPalette;
}

function addSwatch(group, value, name) {
  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = group.querySelector("input").name;
  radio.value = value;
  radio.title = name;
  radio.setAttribute("aria-label", name);
  radio.style.backgroundColor = value;
  group.querySelector(".swatches").append(radio);
  return radio;
}

function createEditor(target, title) {
  const form = template.cloneNode(true);
  const statusLine = form.querySelector("output");
  statusLine.setAttribute("aria-label", title);
  form.id = target + "-form";
  const fields = form.elements;
  const editor = form.querySelector("fieldset");
  const publish = form.querySelector("#publish");
  const cancel = form.querySelector("#cancel");
  const noticeStatus = form.querySelector("#notice-status");
  const heading = document.createElement("h2");
  heading.textContent = title;
  editor.querySelector("legend").textContent = title;
  editor.querySelector("legend").after(heading);
  form.setAttribute("aria-label", title);
  for (const element of form.querySelectorAll("[id]"))
    element.id = target + "-" + element.id;
  for (const attr of ["for", "aria-labelledby"]) {
    for (const element of form.querySelectorAll("[" + attr + "]")) {
      element.setAttribute(
        attr,
        element
          .getAttribute(attr)
          .split(" ")
          .map((id) => target + "-" + id)
          .join(" "),
      );
    }
  }
  for (const row of form.querySelectorAll("[data-preview]")) row.hidden = false;
  columns.append(form);
  for (const group of form.querySelectorAll(".font-color")) {
    for (const [value, name] of paletteFor(group)) addSwatch(group, value, name);
  }
  const dates = {};
  for (const date of form.querySelectorAll('input[type="datetime-local"]'))
    dates[date.name] = schedulePicker(date, target + "-" + date.name + "-time");
  let build;
  const translations = {};
  let copy;
  for (const section of sections()) {
    section.message.hidden = true;
    section.message.readOnly = true;
    const group = document.createElement("div");
    section.message.after(group);
    translations[section.id] = {};
    for (const [key, name] of Object.entries(languages)) {
      const label = document.createElement("label");
      const area = document.createElement("textarea");
      const counter = document.createElement("small");
      counter.className = "notice-count";
      counter.id = [target, section.id, key, "count"].join("-");
      area.setAttribute("aria-label", name);
      area.setAttribute("aria-describedby", counter.id);
      label.append(name, area, counter);
      group.append(label);
      translations[section.id][key] = area;
    }
    if (section.id === "result") {
      copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = "메인 문구 8개를 결과창으로 복사";
      copy.onclick = () => {
        for (const key of Object.keys(languages))
          translations.result[key].value = translations.main[key].value;
        statusLine.value = "";
        renderOptions();
        if (same.checked) setMatching(false);
      };
      group.prepend(copy);
    }
  }

  function localized(section) {
    return Object.fromEntries(
      Object.entries(translations[section.id]).map(([key, area]) => [
        key,
        area.value,
      ]),
    );
  }

  function sections() {
    return [
      {
        id: "main",
        enabled: fields.enabled,
        message: fields.message,
        maxFont: fields.mainMaxFont,
        minFont: fields.mainMinFont,
        bold: fields.mainBold,
        semiBold: fields.mainSemiBold,
        color: fields.mainColor,
        boxColor: fields.mainBoxColor,
        mode: fields.mode,
        range: [dates.start, dates.end],
        rangeOnce: [dates.onceStart, dates.onceEnd],
      },
      {
        id: "result",
        enabled: fields.resultEnabled,
        message: fields.result,
        maxFont: fields.resultMaxFont,
        minFont: fields.resultMinFont,
        bold: fields.resultBold,
        semiBold: fields.resultSemiBold,
        color: fields.resultColor,
        boxColor: fields.resultBoxColor,
        mode: fields.resultMode,
        range: [dates.resultStart, dates.resultEnd],
        rangeOnce: [dates.resultOnceStart, dates.resultOnceEnd],
      },
    ];
  }

  function renderOptions() {
    publish.disabled = true;
    copy.disabled = fields.resultEnabled.value !== "yes";
    const rules =
      noticePolicies[selected.dataset.game] ?? noticePolicies.default;
    for (const section of sections()) {
      const lines = section.id === "main" ? rules.mainLines : rules.resultLines;
      const enabled = section.enabled.value === "yes";
      section.message.disabled = !enabled;
      section.maxFont.disabled = section.minFont.disabled = !enabled;
      section.bold.disabled = section.semiBold.disabled = !enabled;
      for (const colors of [section.boxColor, section.color]) {
        for (const radio of colors) radio.disabled = !enabled;
        const group = colors[0].closest(".font-color");
        group.querySelector(".color-name").textContent =
          colors.value === "none" ? "" : paletteFor(group).get(colors.value) ?? colors.value;
      }
      const [lower, upper] = (section.id === "main" && rules.mainFont) || [1, 100];
      section.minFont.min = section.maxFont.min = String(lower);
      section.maxFont.max = String(upper);
      section.minFont.max = String(Math.min(upper, section.maxFont.value || upper));
      for (const option of section.mode) option.disabled = !enabled;
      for (const [key, area] of Object.entries(translations[section.id])) {
        area.disabled = !enabled;
        const counter = area.nextElementSibling;
        const policy = rules.limits[key];
        const max = policy[section.id];
        const count = Array.from(
          area.value.normalize("NFC").replace("{update}", policy.update),
        ).length;
        area.rows = lines;
        area.placeholder = "최대 " + max + "자 · " + lines + "줄";
        const error =
          count > max
            ? max + "자 이내로 입력해 주세요."
            : area.value.split("\n").length > lines
              ? lines + "줄까지 입력할 수 있습니다."
              : area.value.split("{update}").length > 2
                ? "{update}는 한 번만 입력할 수 있습니다."
                : "";
        counter.textContent = count + " / " + max;
        area.setCustomValidity(error);
      }
      const text = Object.values(localized(section)).join("");
      const available = enabled && text.trim();
      if (available) publish.disabled = false;
      for (const mode of ["range", "rangeOnce"]) {
        const [start, end] = section[mode];
        for (const picker of [start, end]) {
          picker.date.disabled = picker.trigger.disabled = !enabled || section.mode.value !== mode;
          picker.date.required = Boolean(available);
        }
        // An earlier or equal clock time requires an end date at least one day later.
        end.date.min = available && start.date.value && end.date.value &&
          end.value.slice(11) <= start.value.slice(11)
          ? new Date(start.date.valueAsNumber + 86400000).toISOString().slice(0, 10)
          : available ? start.date.value : "";
      }
    }
  }

  function readSection(section, local) {
    const mode = section.mode.value;
    const [start, end] = section[mode] ?? [];
    return {
      ...(local && {
        range: section.range.map((picker) => picker.localValue),
        rangeOnce: section.rangeOnce.map((picker) => picker.localValue),
      }),
      messages: localized(section),
      maxFontSize: section.maxFont.value ? section.maxFont.valueAsNumber : undefined,
      minFontSize: section.minFont.value ? section.minFont.valueAsNumber : undefined,
      bold: section.bold.checked,
      semiBold: section.semiBold.checked,
      fontColor: section.color.value || undefined,
      boxColor: section.boxColor.value || undefined,
      enabled: section.enabled.value === "yes",
      mode,
      start: start?.value ?? "",
      end: end?.value ?? "",
    };
  }

  function fillContent(section, draft) {
    for (const [key, area] of Object.entries(translations[section.id]))
      area.value = draft.messages?.[key] ?? "";
  }

  function fillSection(section, draft) {
    fillContent(section, draft);
    section.maxFont.value = draft.maxFontSize ?? (draft.range ? "" : section.maxFont.defaultValue);
    section.minFont.value = draft.minFontSize ?? (draft.range ? "" : section.minFont.defaultValue);
    section.bold.checked = draft.bold === true;
    section.semiBold.checked = draft.semiBold === true;
    for (const [colors, savedColor] of [
      [section.boxColor, draft.boxColor],
      [section.color, draft.fontColor],
    ]) {
      const group = colors[0].closest(".font-color");
      group.querySelector(".legacy-color")?.remove();
      const color = savedColor?.toLowerCase() ?? "";
      if (color && color !== "none" && !paletteFor(group).has(color))
        addSwatch(group, color, color).classList.add("legacy-color");
      colors.value = color;
    }
    section.enabled.value = draft.enabled ? "yes" : "no";
    section.mode.value = draft.mode;
    const now = Date.now();
    for (const mode of ["range", "rangeOnce"]) {
      const [start, end] = section[mode];
      start.value = draft[mode]?.[0] || scheduleValue(draft.mode === mode && draft.start, false, now);
      end.value = draft[mode]?.[1] || scheduleValue(draft.mode === mode && draft.end, true, now);
    }
  }

  let publication;
  function restore(local) {
    form.reset();
    for (const section of sections()) {
      const slot = section.id === "main" ? build : build.result;
      // Keep untagged drafts available for manual copying without guessing a language.
      section.message.value =
        slot?.legacyDraft ??
        (!slot?.draft?.messages ? (slot?.draft?.message ?? "") : "");
      section.message.hidden = !section.message.value;
      const live = section.id === "main" ? publication : publication.result;
      const posted = live?.published;
      const savedDraft = slot?.draft;
      // Legacy all-version posts have empty placeholders in both target editors.
      // An explicit save (even a blank one) has a messages object.
      const usePosted =
        posted?.messages &&
        !savedDraft?.messages &&
        !savedDraft?.message &&
        !slot?.legacyDraft &&
        savedDraft?.enabled !== false;
      const draft = local?.[section.id] ?? (usePosted ? posted : savedDraft);
      if (draft) fillSection(section, draft);
      const bounds = noticePolicies[selected.dataset.game]?.mainFont;
      if (section.id === "main" && bounds && !local?.main) {
        const [lower, upper] = bounds;
        const clamp = (size) => Math.min(upper, Math.max(lower, size));
        section.minFont.value = clamp(draft?.minFontSize ?? lower);
        section.maxFont.value = clamp(draft?.maxFontSize ?? upper);
      }
      const previous = form.querySelector(
        "#" + target + "-" + section.id + "-previous",
      );
      const text = posted?.message ?? slot?.lastMessage ?? "";
      const modeLabel = Array.from(section.mode)
        .find((input) => input.value === posted?.mode)
        ?.closest("label")
        ?.textContent.replace(/\s+/g, " ")
        .trim();
      const dates = posted?.start && posted.end
        ? posted.start.replace("T", " ") + " – " + posted.end.replace("T", " ")
        : "";
      previous.querySelector("p").textContent = [text, modeLabel, dates]
        .filter(Boolean)
        .join("\n");
      previous.hidden = !text.trim();
    }
    renderOptions();
  }

  function read(local = false) {
    const [main, result] = sections();
    return { main: readSection(main, local), result: readSection(result, local) };
  }

  form.addEventListener("input", (event) => {
    if (event.target.type === "checkbox" && event.target.checked) {
      for (const { bold, semiBold } of sections()) {
        if (event.target === bold) semiBold.checked = false;
        if (event.target === semiBold) bold.checked = false;
      }
    }
    statusLine.value = "";
    renderOptions();
    if (same.checked) setMatching(false);
  });
  cancel.addEventListener("click", () => {
    if (saved.audience === "all" && !latest.reportValidity()) return;
    sync(target, "cancel", cancel.textContent);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (editor.disabled || !event.submitter) return;
    const action = event.submitter.value;
    if (action !== "delete" && !latest.reportValidity()) return;
    sync(target, action, event.submitter.textContent);
  });
  return {
    editor,
    statusLine,
    read,
    copyFrom(draft) {
      statusLine.value = "";
      for (const section of sections()) fillSection(section, draft[section.id]);
      renderOptions();
    },
    hideDraftActions(locked) {
      for (const button of form.querySelectorAll('.actions button[value="save"], .actions button[value="delete"]')) {
        button.hidden = locked;
        button.disabled = locked;
      }
    },
    reset() {
      form.reset();
      noticeStatus.hidden = true;
      for (const previous of form.querySelectorAll(".previous"))
        previous.hidden = true;
    },
    load(data, local, live) {
      build = data;
      publication = live;
      noticeStatus.textContent = live.active
        ? "공지 중 입니다."
        : live.lastMessage || live.result.lastMessage
          ? "공지가 없습니다 = 0"
          : "공지가 없습니다";
      noticeStatus.hidden = false;
      restore(local);
    },
  };
}

const editors = {
  latest: createEditor("latest", "최신 버전"),
  previous: createEditor("previous", "이전 버전들"),
};
template.remove();

function setMatching(matching) {
  same.checked = matching;
  different.checked = !matching;
  editors.previous.hideDraftActions(matching);
}

contentMode.addEventListener("change", () => {
  if (same.checked) editors.previous.copyFrom(editors.latest.read(true));
  setMatching(same.checked);
});

function snapshot() {
  return {
    matching: same.checked,
    latest: latest.value,
    builds: Object.fromEntries(
      Object.entries(editors).map(([key, panel]) => [key, panel.read(true)]),
    ),
  };
}

const reauth = document.querySelector("#reauth");
const loginForm = reauth.querySelector("form");
const password = loginForm.elements.password;
const loginButton = loginForm.querySelector("button");
const loginError = loginForm.querySelector('[role="alert"]');

reauth.addEventListener("cancel", (event) => event.preventDefault());
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (loginButton.disabled) return;
  loginButton.disabled = true;
  loginError.hidden = true;
  password.removeAttribute("aria-invalid");
  const body = new URLSearchParams({ password: password.value });
  password.value = "";
  password.disabled = true;
  try {
    const response = await fetch(loginForm.action, {
      method: "POST",
      headers: { "X-Control-Reauth": "1" },
      body,
      redirect: "error",
    });
    if (response.status !== 204) {
      if (response.status === 401) password.setAttribute("aria-invalid", "true");
      throw new Error("HTTP " + response.status);
    }
    reauth.close();
    // Reload only an interrupted initial read. Never replay a notice action.
    if (!saved) await sync();
  } catch (error) {
    loginError.textContent = error.message;
    loginError.hidden = false;
  } finally {
    password.disabled = loginButton.disabled = false;
    if (reauth.open) password.focus();
  }
});

async function sync(target, action, label) {
  const statusLine = action ? editors[target].statusLine : loadStatus;
  const local = action ? snapshot() : drafts.get(selected);
  const draft = action && editors[target].read();
  const options = action
    ? {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          revision: saved.revision,
          latest: latest.value,
          version: target,
          ...(action === "cancel" ? {} : { ...draft.main, result: draft.result }),
        }),
      }
    : {};
  for (const panel of Object.values(editors)) panel.editor.disabled = true;
  latest.disabled = same.disabled = different.disabled = true;
  for (const game of games.children) game.disabled = true;
  statusLine.value = "";
  try {
    const response = await fetch(
      "/control/api/" + selected.dataset.game,
      options,
    );
    if (response.status === 401) {
      loginError.hidden = true;
      password.removeAttribute("aria-invalid");
      if (!reauth.open) reauth.showModal();
      return;
    }
    if (!response.ok) throw new Error("HTTP " + response.status);
    saved = await response.json();
    latest.value = local?.latest ?? saved.latest;
    for (const [key, panel] of Object.entries(editors)) {
      // Loading the shared response resets both forms, including their outputs.
      const previousStatus = panel.statusLine.value;
      const live =
        saved.audience === "all" ? saved.builds.all : saved.builds[key];
      panel.load(
        saved.builds[key],
        key === target && action !== "cancel" ? null : local?.builds[key],
        live,
      );
      if (previousStatus) panel.statusLine.value = previousStatus;
    }
    setMatching(Boolean(local?.matching) && action !== "delete");
    drafts.delete(selected);
    if (label) statusLine.value = label.trim() + " ✓";
  } catch (error) {
    statusLine.value = error.message;
  } finally {
    for (const game of games.children) game.disabled = false;
    for (const panel of Object.values(editors)) panel.editor.disabled = !saved;
    latest.disabled = same.disabled = different.disabled = !saved;
    if (gameAtLocation() !== selected) selectGame(gameAtLocation());
  }
}

function selectGame(game) {
  if (selected === game && saved) return;
  if (saved) drafts.set(selected, snapshot());
  selected.setAttribute("aria-pressed", "false");
  selected = game;
  selected.setAttribute("aria-pressed", "true");
  document.title = game.textContent + " | Sunny Innovation Lab";
  saved = null;
  setMatching(false);
  latest.value = "";
  for (const panel of Object.values(editors)) panel.reset();
  sync();
}

for (const game of games.children) {
  game.addEventListener("click", () => {
    if (location.pathname !== game.dataset.path)
      history.pushState(null, "", game.dataset.path);
    selectGame(game);
  });
}

window.addEventListener("popstate", () => {
  const game = gameAtLocation();
  if (game !== selected && !game.disabled) selectGame(game);
});

sync();
