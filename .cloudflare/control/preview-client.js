const form = document.querySelector("#notice-form");
const fields = form.elements;
for (const button of form.querySelectorAll('button[type="submit"]'))
  button.disabled = true;
fields.editor.disabled = false;
document.querySelector("#notice-status").hidden = false;

const games = document.querySelector(".games");
const drafts = new Map();
let selected = games.querySelector('[aria-pressed="true"]');
document.querySelector("h1").hidden = true;
games.hidden = false;
for (const row of form.querySelectorAll("[data-preview]")) row.hidden = false;

for (const game of games.querySelectorAll("button")) {
  game.addEventListener("click", () => {
    if (selected === game) return;
    const draft = new FormData(form);
    // FormData omits disabled dates when switching away from a range.
    for (const date of form.querySelectorAll('input[type="date"]'))
      draft.set(date.name, date.value);
    drafts.set(selected, draft);
    selected.setAttribute("aria-pressed", "false");
    selected = game;
    selected.setAttribute("aria-pressed", "true");
    document.title = game.textContent + " | Sunny Innovation Lab";
    form.reset();
    for (const [name, value] of drafts.get(game) ?? [])
      fields[name].value = value;
    updateDates();
  });
}

function updateDates() {
  for (const row of form.querySelectorAll(".dates")) {
    const [option, start, end] = row.querySelectorAll("input");
    start.disabled = end.disabled = !option.checked;
    end.min = start.value;
  }
}

form.addEventListener("input", updateDates);
fields.cancel.addEventListener("click", () => {
  form.reset();
  updateDates();
});
updateDates();
