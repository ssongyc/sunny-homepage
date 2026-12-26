const steps = [
  {
    image: "kitchen-locked.jpg",
    alt: { en: "The kitchen with the cat inside a locked carrier.", ko: "주방의 잠긴 이동장 안에 있는 고양이." },
    action: { en: "Zoom in on the mat", ko: "매트를 확대해 주세요." },
    x: 30,
    y: 73,
    width: 20,
    height: 16,
  },
  {
    image: "carrier-locked.jpg",
    alt: { en: "A close-up of the locked carrier beside the checkered mat.", ko: "체크무늬 매트 옆의 잠긴 이동장." },
    action: { en: "Lift the corner of the mat", ko: "매트 모서리를 들어 올려 주세요." },
    x: 56,
    y: 67,
    width: 11,
    height: 16,
  },
  {
    image: "key-revealed.jpg",
    alt: { en: "A key on the floor under the mat's lifted corner.", ko: "들어 올린 매트 모서리 아래에 놓인 열쇠." },
    action: { en: "Pick up the key", ko: "열쇠를 주워 주세요." },
    x: 54.6,
    y: 69.5,
    width: 7,
    height: 11,
  },
  {
    image: "key-collected.jpg",
    alt: { en: "The carrier is still locked, and the key is in the inventory.", ko: "잠긴 이동장과 아이템 목록에 들어간 열쇠." },
    action: { en: "Select the key in the inventory", ko: "아이템 목록에서 열쇠를 선택해 주세요." },
    x: 25.9,
    y: 87.5,
    width: 8.5,
    height: 13,
  },
  {
    image: "key-selected.jpg",
    alt: { en: "The inventory highlights the selected key.", ko: "아이템 목록에서 선택된 열쇠." },
    action: { en: "Unlock the cat carrier", ko: "고양이 이동장의 잠금장치를 풀어 주세요." },
    x: 29.8,
    y: 48.5,
    width: 8,
    height: 13,
  },
  {
    image: "carrier-open.jpg",
    alt: { en: "The cat stretches in front of the open carrier.", ko: "열린 이동장 앞에서 기지개를 켜는 고양이." },
    action: { en: "Return to the kitchen", ko: "주방으로 돌아가 주세요." },
    x: 9.8,
    y: 87.3,
    width: 7,
    height: 13,
  },
  {
    image: "kitchen-free.jpg",
    alt: { en: "The cat is out of the carrier and sitting in the kitchen.", ko: "이동장에서 나와 주방에 앉아 있는 고양이." },
  },
];

const languageSelect = document.querySelector(".page-language");
const teamIllustration = document.querySelector(".team-illustration");
const tutorial = document.querySelector(".tutorial");
const title = tutorial.querySelector("#tutorial-title");
const target = tutorial.querySelector(".tutorial-target");
const play = tutorial.querySelector(".tutorial-play");
const status = tutorial.querySelector(".tutorial-status");
const paw = tutorial.querySelector(".tutorial-paw");
let scene = tutorial.querySelector(".tutorial-scene");
let currentStep = 0;
let changing = false;
let started = false;
let error = "";
let language = new URL(window.location.href).searchParams.get("lang") === "ko" ? "ko" : "en";

const messages = {
  ko: {
    language: "언어",
    title: "튜토리얼",
    team: "개발자 두 명, 기획자 한 명, 아티스트 한 명 앞에 있는 노란색과 흰색의 Meowscape 고양이.",
    intro: "Meowscape를 어떻게 하는지 잠시 설명 드릴까요? Play 버튼을 눌러 주세요.",
    complete: "튜토리얼이 끝났습니다.",
    sceneError: "튜토리얼 장면을 불러오지 못했습니다.",
    loadError: "튜토리얼 이미지를 불러오지 못했습니다.",
  },
  en: {
    language: "Language",
    title: "Play the tutorial",
    team: teamIllustration.alt,
    intro: status.textContent.trim(),
    complete: "Tutorial complete.",
    sceneError: "Could not load the tutorial image.",
    loadError: "Could not load the tutorial images.",
  },
};

function renderLanguage() {
  const message = messages[language];
  const step = steps[currentStep];
  document.documentElement.lang = language;
  languageSelect.setAttribute("aria-label", message.language);
  title.textContent = message.title;
  teamIllustration.alt = message.team;
  scene.alt = step.alt[language];
  if (step.action) target.setAttribute("aria-label", step.action[language]);

  if (error) {
    status.textContent = message[error];
  } else if (!started) {
    status.textContent = message.intro;
  } else {
    status.textContent = step.action ? step.action[language] : message.complete;
  }
}

languageSelect.value = language;
languageSelect.disabled = false;
languageSelect.addEventListener("change", () => {
  language = languageSelect.value;
  const url = new URL(window.location.href);
  url.searchParams.set("lang", language);
  window.history.replaceState(window.history.state, "", url);
  renderLanguage();
});
renderLanguage();

function markStep() {
  const step = steps[currentStep];
  const completed = currentStep === steps.length - 1;
  const previousFocus = document.activeElement;

  if (!completed) {
    target.style.setProperty("--target-x", step.x + "%");
    target.style.setProperty("--target-y", step.y + "%");
    target.style.setProperty("--target-width", step.width + "%");
    target.style.setProperty("--target-height", step.height + "%");

  } else {
    play.textContent = "Play Again?";
  }

  renderLanguage();
  target.hidden = completed;
  play.hidden = !completed;
  if (previousFocus === target || previousFocus === play) {
    (completed ? play : target).focus({ preventScroll: true });
  }
}

async function showStep(index) {
  if (changing) return;
  changing = true;
  const trigger = currentStep === steps.length - 1 ? play : target;
  trigger.setAttribute("aria-disabled", "true");

  try {
    const next = scene.cloneNode();
    next.src = new URL(steps[index].image, import.meta.url).href;
    await next.decode();
    scene.replaceWith(next);
    scene = next;
    currentStep = index;
    error = "";
    markStep();
  } catch {
    error = "sceneError";
    renderLanguage();
  } finally {
    trigger.removeAttribute("aria-disabled");
    changing = false;
  }
}

target.addEventListener("click", () => showStep(currentStep + 1));
play.addEventListener("click", () => {
  if (!started) {
    started = true;
    markStep();
  } else {
    showStep(0);
  }
});

try {
  await Promise.all([scene.decode(), paw.decode()]);
  play.disabled = false;
} catch {
  error = "loadError";
  renderLanguage();
}
