// Profile photo flips into a satellite-imagery globe that tours the places behind each achievement,
// flips back to the photo, and repeats.
(() => {
    const figure = document.querySelector(".globe-flip");
    if (!figure) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const LIB = "https://cdn.jsdelivr.net/npm/globe.gl@2.46.2/dist/globe.gl.min.js";
    const IMG = "https://cdn.jsdelivr.net/npm/three-globe@2.45.0/example/img/";
    const STOPS = [
        { lat: 23.81, lng: 90.41, icon: "🏠", title: "Bangladesh", detail: "Where it all started" },
        { lat: 7.88, lng: 98.39, icon: "🥇", title: "Gold Medal", detail: "Int'l Robot Olympiad 2022 · Phuket" },
        { lat: 37.98, lng: 23.73, icon: "🥈", title: "Silver Medal", detail: "Int'l Robot Olympiad 2023 · Athens" },
        { lat: 33.58, lng: -101.85, icon: "🎓", title: "Texas Tech University", detail: "EE &amp; research · Lubbock" },
    ];
    const PHOTO_MS = 1000, PHOTO_REPEAT_MS = 2500, FLIP_MS = 600;
    const TRAVEL_MS = 1200, HOLD_MS = 1400, END_HOLD_MS = 1800;
    // The canvas is larger than the photo so the atmosphere glow fades out instead of being clipped;
    // the camera sits further back so the globe itself still matches the photo size.
    const CANVAS_SCALE = 1.4, ALTITUDE = 2.25;

    const wait = ms => new Promise(r => setTimeout(r, ms));
    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const s = document.createElement("script");
            s.src = src; s.onload = resolve; s.onerror = reject;
            document.head.append(s);
        });
    }
    function loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = resolve; img.onerror = reject; img.src = src;
        });
    }

    const host = figure.querySelector(".flip-back");
    const tag = document.createElement("div");
    tag.className = "globe-label";
    let tagStop = null;

    function showTag(stop) {
        tagStop = stop;
        tag.innerHTML = stop
            ? `<span class="globe-label__icon" aria-hidden="true">${stop.icon}</span><span><strong>${stop.title}</strong><br>${stop.detail}</span>`
            : "";
        tag.classList.toggle("is-visible", Boolean(stop));
    }

    function start() {
        const photo = figure.querySelector(".flip-front").clientWidth;
        const size = Math.round(photo * CANVAS_SCALE);
        const pad = (size - photo) / 2;
        const globe = Globe({ animateIn: false })(host)
            .width(size).height(size)
            .backgroundColor("rgba(0,0,0,0)")
            .globeImageUrl(IMG + "earth-blue-marble.jpg")
            .bumpImageUrl(IMG + "earth-topology.png")
            .showAtmosphere(true).atmosphereColor("#9fd3ff").atmosphereAltitude(0.18)
            .arcColor(() => ["#ffd54a", "#ff7a59"])
            .arcStroke(0.9)
            .arcAltitudeAutoScale(0.45)
            .arcDashLength(1)
            .arcDashGap(d => d.done ? 0 : 2)
            .arcDashInitialGap(d => d.done ? 0 : 1)
            .arcDashAnimateTime(d => d.done ? 0 : TRAVEL_MS)
            .pointColor(() => "#ffffff").pointAltitude(0.01).pointRadius(0.9);
        const controls = globe.controls();
        controls.enableZoom = controls.enableRotate = controls.enablePan = false;
        const stage = host.firstElementChild;
        stage.classList.add("globe-stage");
        stage.style.left = stage.style.top = `${-pad}px`;
        host.append(tag);

        // Keep the label pinned to its place while the camera moves.
        (function follow() {
            if (tagStop) {
                const { x, y } = globe.getScreenCoords(tagStop.lat, tagStop.lng, 0.01);
                tag.style.transform = `translate(${x - pad}px, ${y - pad}px) translate(-50%, calc(-100% - 10px))`;
            }
            requestAnimationFrame(follow);
        })();

        const at = s => ({ lat: s.lat, lng: s.lng, altitude: ALTITUDE });

        async function tour() {
            const arcs = [];
            const shown = [STOPS[0]];
            globe.resumeAnimation();
            globe.arcsData([]).pointsData(shown.slice());
            globe.pointOfView(at(STOPS[0]), 0);
            figure.classList.add("is-globe");
            await wait(FLIP_MS);
            showTag(STOPS[0]);
            await wait(HOLD_MS);

            for (let i = 1; i < STOPS.length; i++) {
                const from = STOPS[i - 1], to = STOPS[i];
                const arc = { startLat: from.lat, startLng: from.lng, endLat: to.lat, endLng: to.lng, done: false };
                arcs.push(arc);
                showTag(null);
                globe.arcsData(arcs.slice());
                globe.pointOfView(at(to), TRAVEL_MS);
                await wait(TRAVEL_MS);
                arc.done = true;
                shown.push(to);
                globe.arcsData(arcs.slice()).pointsData(shown.slice());
                showTag(to);
                await wait(i === STOPS.length - 1 ? END_HOLD_MS : HOLD_MS);
            }

            showTag(null);
            figure.classList.remove("is-globe");
            await wait(FLIP_MS);
            globe.pauseAnimation();
        }

        (async function loop() {
            for (;;) {
                await tour();
                await wait(PHOTO_REPEAT_MS);
            }
        })();
    }

    Promise.all([loadScript(LIB), loadImage(IMG + "earth-blue-marble.jpg"), wait(PHOTO_MS)])
        .then(start)
        .catch(() => {});
})();
