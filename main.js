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

// Start muted videos on screen and pause them when they leave the viewport.
const autoplayVideos = document.querySelectorAll("video[data-autoplay-in-view]");
autoplayVideos.forEach(video => {
    const rate = Number(video.dataset.autoplayInView);
    video.defaultPlaybackRate = video.playbackRate = rate;
});
if ("IntersectionObserver" in window) {
    const videoObserver = new IntersectionObserver(entries => {
        for (const { target: video, isIntersecting } of entries) {
            if (isIntersecting) video.play().catch(() => {});
            else video.pause();
        }
    }, { threshold: 0.5 });
    autoplayVideos.forEach(video => videoObserver.observe(video));
}

