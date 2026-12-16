"use strict";

const themes = [
  { name: "BUILD", subtitle: "Brick by Brick, Prayer by Prayer", answered: "Look What God Built!", color: "#e7ece0" },
  { name: "ROOTED", subtitle: "Rooted and Grounded in Love", answered: "Look What God Grew!", color: "#e5ebdf" },
  { name: "FAITH IN BLOOM", subtitle: "A Garden of Prayers", answered: "In Full Bloom", color: "#f2e7e5" },
  { name: "OPEN HEAVEN", subtitle: "Praying With Expectation", answered: "Heaven Answered", color: "#e3ebee" },
  { name: "FIRM FOUNDATION", subtitle: "Standing on His Promises", answered: "Standing Testimonies", color: "#eee9df" },
  { name: "WALL OF FAITH", subtitle: "Believe. Pray. Trust.", answered: "God Did It!", color: "#e9e7ef" }
];

const initialPrayers = () => [
  { category: "Health & Healing", text: "Pray for a husband's healing.", count: 12, answered: false, anonymous: false, prayed: false },
  { category: "Finances", text: "Pray for financial provision.", count: 8, answered: false, anonymous: false, prayed: false },
  { category: "Family", text: "Pray for family restoration.", count: 5, answered: false, anonymous: false, prayed: false },
  { category: "Career & Business", text: "Employment opportunity received.", count: 0, answered: true, anonymous: false, prayed: false }
];

const boards = [
  { name: "Personal", icon: "⌂", prayers: initialPrayers(), theme: 0 },
  { name: "Church", icon: "♧", prayers: [], theme: 0 },
  { name: "Family", icon: "♡", prayers: [], theme: 0 },
  { name: "Organization", icon: "◇", prayers: [], theme: 0 }
];

let selectedBoard = 0;
const byId = (id) => document.getElementById(id);
const nav = byId("board-nav");
const mobileBoard = byId("mobile-board");
const themeSelect = byId("theme-select");

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

boards.forEach((board, index) => {
  const option = element("option", "", board.name);
  option.value = index;
  mobileBoard.append(option);
});
themes.forEach((theme, index) => {
  const option = element("option", "", theme.name);
  option.value = index;
  themeSelect.append(option);
});

function selectBoard(index) {
  selectedBoard = index;
  byId("prayer-form").reset();
  byId("word-count").textContent = "0 / 25";
  byId("form-error").textContent = "";
  render();
}

function renderNav() {
  nav.replaceChildren();
  boards.forEach((board, index) => {
    const button = element("button", `board-link${index === selectedBoard ? " active" : ""}`);
    button.type = "button";
    if (index === selectedBoard) button.setAttribute("aria-current", "page");
    button.append(element("span", "nav-icon", board.icon), document.createTextNode(board.name));
    if (index === selectedBoard) button.append(element("span", "check", "✓"));
    button.addEventListener("click", () => selectBoard(index));
    nav.append(button);
  });
  mobileBoard.value = String(selectedBoard);
  byId("breadcrumb").textContent = `MY ${boards[selectedBoard].name.toUpperCase()} BOARD`;
}

function renderTheme(board) {
  const theme = themes[board.theme];
  byId("theme-title").textContent = theme.name;
  byId("theme-subtitle").textContent = theme.subtitle;
  byId("answered-title").replaceChildren(document.createTextNode(`${theme.answered} `), element("span", "", "✦"));
  document.querySelector(".hero").style.backgroundColor = theme.color;
  themeSelect.value = String(board.theme);
}

function prayerCard(prayer) {
  const card = element("article", "prayer-card");
  card.append(element("div", "card-category", prayer.category.toUpperCase()), element("p", "card-text", prayer.text));
  card.append(element("div", "card-author", prayer.anonymous ? "Shared anonymously" : "Shared with this board"));
  const actions = element("div", "card-actions");
  const pray = element("button", "pray-button", prayer.prayed ? "♥ Prayed" : "♡ I Prayed");
  pray.type = "button";
  pray.setAttribute("aria-pressed", String(prayer.prayed));
  pray.addEventListener("click", () => {
    prayer.count += prayer.prayed ? -1 : 1;
    prayer.prayed = !prayer.prayed;
    render();
  });
  const count = element("span", "prayed-count", `${prayer.count} prayed`);
  const answered = element("button", "text-button answered-action", "Mark answered →");
  answered.type = "button";
  answered.addEventListener("click", () => { prayer.answered = true; render(); });
  actions.append(pray, count, answered);
  card.append(actions);
  return card;
}

function answeredCard(prayer) {
  const card = element("article", "answered-card");
  const body = element("div", "answered-body");
  body.append(element("div", "card-category", prayer.category.toUpperCase()), element("p", "card-text", prayer.text));
  const restore = element("button", "text-button", "Return to prayer wall ↗");
  restore.type = "button";
  restore.addEventListener("click", () => { prayer.answered = false; render(); });
  card.append(element("span", "answered-check", "✓"), body, restore);
  return card;
}

function render() {
  const board = boards[selectedBoard];
  renderNav();
  renderTheme(board);
  const active = board.prayers.filter((prayer) => !prayer.answered);
  const answered = board.prayers.filter((prayer) => prayer.answered);
  byId("active-count").textContent = active.length;
  byId("answered-count").textContent = answered.length;
  byId("wall-count").textContent = `${active.length} ${active.length === 1 ? "prayer" : "prayers"}`;
  byId("prayer-cards").replaceChildren(...(active.length ? active.map(prayerCard) : [element("p", "empty-state", "No prayers here yet. Add a fictional prayer to begin.")]));
  byId("answered-cards").replaceChildren(...(answered.length ? answered.map(answeredCard) : [element("p", "empty-state", "Answered prayers will appear here.")]));
}

mobileBoard.addEventListener("change", () => selectBoard(Number(mobileBoard.value)));
themeSelect.addEventListener("change", () => {
  boards[selectedBoard].theme = Number(themeSelect.value);
  renderTheme(boards[selectedBoard]);
});

const request = byId("request");
function wordCount() {
  const text = request.value.trim();
  return text ? text.split(/\s+/).length : 0;
}
request.addEventListener("input", () => {
  byId("word-count").textContent = `${wordCount()} / 25`;
  byId("form-error").textContent = "";
});
byId("prayer-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = request.value.trim();
  if (!text || wordCount() > 25) {
    byId("form-error").textContent = !text ? "Please enter a prayer request." : "Please keep your request to 25 words or fewer.";
    return;
  }
  boards[selectedBoard].prayers.unshift({
    category: byId("category").value,
    text,
    count: 0,
    answered: false,
    anonymous: byId("anonymous").checked,
    prayed: false
  });
  event.currentTarget.reset();
  byId("word-count").textContent = "0 / 25";
  byId("form-error").textContent = "";
  render();
});

render();
