const toggle = document.querySelector("#light-toggle");
let savedTheme;
try {
    savedTheme = localStorage.getItem("theme");
} catch {
    // Browsers with storage disabled can still switch themes for this visit.
}

function renderTheme() {
    const dark = savedTheme !== "light";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    toggle.setAttribute("aria-pressed", String(dark));
}

renderTheme();
toggle.hidden = false;
toggle.addEventListener("click", () => {
    savedTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    renderTheme();
    try {
        localStorage.setItem("theme", savedTheme);
    } catch {
        // Keep the in-memory preference.
    }
});

const menu = document.querySelector("#navigation");
const menuToggle = document.querySelector(".navbar-toggler");
function setMenu(open) {
    menu.classList.toggle("show", open);
    menuToggle.classList.toggle("collapsed", !open);
    menuToggle.setAttribute("aria-expanded", String(open));
}
menuToggle.addEventListener("click", () => setMenu(!menu.classList.contains("show")));

function updateNavigation() {
    const current = location.hash || "#about";
    for (const link of menu.querySelectorAll(".nav-link")) {
        const active = link.hash === current;
        link.parentElement.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
    }
}
menu.addEventListener("click", event => {
    if (event.target.closest(".nav-link")) setMenu(false);
});
window.addEventListener("hashchange", updateNavigation);
updateNavigation();

const progress = document.querySelector("#progress");
const navbar = document.querySelector("nav");
function updateProgress() {
    const range = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    progress.value = range > 0 ? window.scrollY / range : 1;
}
const layoutObserver = new ResizeObserver(() => {
    progress.style.top = navbar.getBoundingClientRect().bottom + "px";
    updateProgress();
});
layoutObserver.observe(navbar);
layoutObserver.observe(document.body);
window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress);
updateProgress();

const timeline = document.querySelector(".month-timeline");
const roles = [...timeline.querySelectorAll(".role-span")];
function monthIndex(date) {
    const [year, month] = date.split("-").map(Number);
    return year * 12 + month - 1;
}
const today = new Date();
const currentMonth = today.getFullYear() * 12 + today.getMonth();
const ranges = roles.map(role => {
    const [start, end] = role.querySelectorAll("time");
    const startMonth = monthIndex(start.dateTime);
    if (role.classList.contains("timeline-milestone")) return { start: startMonth, end: startMonth };
    return { start: startMonth, end: end ? monthIndex(end.dateTime) : currentMonth };
});
const newest = Math.max(currentMonth, ...ranges.map(range => range.end));
const oldest = Math.min(...ranges.map(range => range.start));
timeline.style.setProperty("--months", newest - oldest);
const OPEN_END_MONTHS = 2;
timeline.style.setProperty("--open-end", OPEN_END_MONTHS);
const endpoints = new Set(ranges.flatMap(({ start, end }) => [start, end]));
for (let month = newest; month >= oldest; month--) {
    const date = new Date(Math.floor(month / 12), month % 12, 1);
    const tick = document.createElement("div");
    tick.className = "month-tick";
    const label = date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    tick.title = label;
    // The newest months fade out as dots instead of claiming an exact "Present".
    if (newest - month < OPEN_END_MONTHS) tick.classList.add("open-end");
    if (endpoints.has(month) || month % 3 === 0) {
        const text = document.createElement("span");
        text.textContent = month === currentMonth ? "Present" : label;
        tick.append(text);
    }
    timeline.querySelector(".month-axis").append(tick);
}
roles.forEach((role, index) => {
    const { start, end } = ranges[index];
    role.style.setProperty("--offset", newest - end);
    role.style.setProperty("--duration", end - start);
    if (!role.classList.contains("timeline-milestone") && role.querySelectorAll("time").length < 2) role.classList.add("ongoing");
});
timeline.classList.add("scaled");

const projectGrid = document.querySelector(".project-cards");
const projectCards = [...projectGrid.children];
function packProjects() {
    const style = getComputedStyle(projectGrid);
    const columns = Number(style.getPropertyValue("--project-columns"));
    const gap = parseFloat(style.columnGap);
    const nextRow = Array(columns).fill(1);
    projectCards.forEach((card, index) => {
        const column = index % columns;
        const height = Math.ceil(card.offsetHeight);
        card.style.gridColumn = String(column + 1);
        card.style.gridRow = nextRow[column] + " / span " + Math.max(1, height);
        nextRow[column] += height + Math.round(gap);
    });
}
projectGrid.classList.add("packed");
packProjects();
const projectObserver = new ResizeObserver(packProjects);
projectCards.forEach(card => projectObserver.observe(card));
window.addEventListener("resize", packProjects);

// Play the day-in-my-life video while it is on screen; browsers only allow muted autoplay.
const dayVideo = document.querySelector("#day-in-my-life video");
if (dayVideo) dayVideo.defaultPlaybackRate = dayVideo.playbackRate = 1.5;
if (dayVideo && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) dayVideo.play().catch(() => {});
        else dayVideo.pause();
    }, { threshold: 0.5 }).observe(dayVideo);
}

// Honors & Achievements tabs.
const honorTabs = [...document.querySelectorAll(".honor-tab")];
function selectHonorTab(tab) {
    for (const t of honorTabs) {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    }
}
honorTabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectHonorTab(tab));
    tab.addEventListener("keydown", event => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        const next = honorTabs[(i + step + honorTabs.length) % honorTabs.length];
        selectHonorTab(next);
        next.focus();
    });
});
