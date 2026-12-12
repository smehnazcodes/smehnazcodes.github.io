// Profile photo flips into a globe that tours the places behind each achievement, then flips back.
(() => {
    const figure = document.querySelector(".globe-flip");
    if (!figure || !window.d3 || !window.topojson) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const STOPS = [
        { coords: [90.41, 23.81], icon: "🏠", text: "Where it all started: <strong>Bangladesh</strong>" },
        { coords: [98.39, 7.88], icon: "🥇", text: "<strong>Gold Medal</strong>, 24th International Robot Olympiad 2022 · Phuket, Thailand" },
        { coords: [23.73, 37.98], icon: "🥈", text: "<strong>Silver Medal</strong>, 25th International Robot Olympiad 2023 · Athens, Greece" },
        { coords: [-101.85, 33.58], icon: "🎓", text: "<strong>Texas Tech University</strong>: Electrical Engineering &amp; research · Lubbock, Texas" },
    ];
    const START_DELAY = 1000, FLIP_MS = 800, TRAVEL_MS = 1800, HOLD_MS = 2000, END_HOLD_MS = 2500;

    const canvas = figure.querySelector("canvas");
    const caption = figure.querySelector(".globe-caption");
    const ctx = canvas.getContext("2d");
    const projection = d3.geoOrthographic().clipAngle(90).precision(0.5);
    const path = d3.geoPath(projection, ctx);
    const sphere = { type: "Sphere" };
    let land = null;
    let size = 0;

    function resize() {
        const dpr = window.devicePixelRatio || 1;
        size = canvas.clientWidth;
        canvas.width = canvas.height = Math.round(size * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        projection.translate([size / 2, size / 2]).scale(size / 2 - 1);
    }

    function palette() {
        const dark = document.documentElement.dataset.theme === "dark";
        const accent = getComputedStyle(document.documentElement).getPropertyValue("--global-theme-color").trim() || "#5134fe";
        return dark
            ? { ocean: "#14233a", land: "#3c5a78", border: "#5c7b9a", accent }
            : { ocean: "#d7e9f7", land: "#9cc49a", border: "#6f9a6d", accent };
    }

    function draw(arcs, activeArc, pins) {
        const c = palette();
        ctx.clearRect(0, 0, size, size);
        ctx.beginPath(); path(sphere); ctx.fillStyle = c.ocean; ctx.fill();
        ctx.beginPath(); path(land); ctx.fillStyle = c.land; ctx.fill();
        ctx.lineWidth = 0.5; ctx.strokeStyle = c.border; ctx.stroke();

        ctx.lineCap = "round";
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = Math.max(2, size / 110);
        for (const arc of arcs.concat(activeArc ? [activeArc] : [])) {
            ctx.beginPath(); path(arc); ctx.stroke();
        }

        const [cx, cy] = projection.rotate().map(v => -v);
        for (const pin of pins) {
            if (d3.geoDistance(pin.coords, [cx, cy]) > Math.PI / 2) continue;
            const [x, y] = projection(pin.coords);
            ctx.beginPath(); ctx.arc(x, y, size / 45, 0, 2 * Math.PI);
            ctx.fillStyle = "#fff"; ctx.fill();
            ctx.lineWidth = 2; ctx.strokeStyle = c.accent; ctx.stroke();
            if (pin === pins[pins.length - 1]) {
                ctx.font = `${Math.round(size / 9)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
                ctx.textAlign = "center"; ctx.textBaseline = "bottom";
                ctx.fillText(pin.icon, x, y - size / 40);
            }
        }
    }

    const wait = ms => new Promise(r => setTimeout(r, ms));
    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    function animate(ms, step) {
        return new Promise(resolve => {
            const start = performance.now();
            function frame(now) {
                const t = Math.min(1, (now - start) / ms);
                step(ease(t));
                if (t < 1) requestAnimationFrame(frame); else resolve();
            }
            requestAnimationFrame(frame);
        });
    }
    function showCaption(stop) {
        caption.innerHTML = `<span aria-hidden="true">${stop.icon}</span> ${stop.text}`;
        caption.classList.add("is-visible");
    }
    const view = ([lon, lat]) => [-lon, -lat * 0.6];

    async function tour() {
        resize();
        const arcs = [], pins = [STOPS[0]];
        projection.rotate(view(STOPS[0].coords));
        draw(arcs, null, pins);
        figure.classList.add("is-globe");
        await wait(FLIP_MS);
        showCaption(STOPS[0]);
        await wait(HOLD_MS);

        for (let i = 1; i < STOPS.length; i++) {
            const from = STOPS[i - 1].coords, to = STOPS[i].coords;
            const route = d3.geoInterpolate(from, to);
            const turn = d3.geoInterpolate(from, to);
            caption.classList.remove("is-visible");
            await animate(TRAVEL_MS, t => {
                projection.rotate(view(turn(t)));
                const points = d3.range(0, 1.0001, 0.02).map(s => route(s * t));
                draw(arcs, { type: "LineString", coordinates: points }, pins);
            });
            arcs.push({ type: "LineString", coordinates: d3.range(0, 1.0001, 0.02).map(route) });
            pins.push(STOPS[i]);
            draw(arcs, null, pins);
            showCaption(STOPS[i]);
            await wait(i === STOPS.length - 1 ? END_HOLD_MS : HOLD_MS);
        }

        caption.classList.remove("is-visible");
        figure.classList.remove("is-globe");
    }

    const landData = fetch("https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json")
        .then(r => r.json())
        .then(world => { land = topojson.feature(world, world.objects.land); });
    Promise.all([landData, wait(START_DELAY)]).then(tour).catch(() => {});
    window.addEventListener("resize", () => { if (figure.classList.contains("is-globe")) resize(); });
})();
