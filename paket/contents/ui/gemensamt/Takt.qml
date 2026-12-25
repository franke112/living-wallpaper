import QtQuick
import QtQuick.Window

// The heartbeat of a scene: beat(dt) `fps` times a second or the nearest rate below it that divides the display's refresh rate, evenly spaced.
// Why not a plain repeating Timer: it counts whole milliseconds (80 a second at 160 Hz is 12.5 ms) and drifts against the display, so frames come
// after 1, 2 or 3 refreshes. Why not FrameAnimation: while it runs Qt repaints at every refresh. Here a single-shot Timer is aimed at a grid of
// frames; the grid (length and phase of one frame) is measured by a short burst of back-to-back frames now and then. QML cannot read
// the refresh rate (Screen.refreshRate does not exist), this is also how it is found.
Item {
    id: takt
    property real fps: 20
    property bool running: true
    property real period: 0                                    // ms of one refresh, 0 = not measured yet
    readonly property real hz: period ? 1000/period : 0
    readonly property int every: period ? Math.max(1, Math.ceil(hz/Math.max(1, fps) - .05)) : 0      // refreshes per beat
    readonly property real rate: every ? hz/every : fps        // beats a second as they really are
    signal beat(real dt)                                       // dt in seconds: the even step, not the measured one, so that motion is even

    property real anchor: 0                                    // ms, the time of one measured frame
    property real aim: 0                                       // when the frame of the next beat should leave
    property real lag: 6                                       // ms from a beat to its frame being swapped, learned
    property real fired: 0
    property real last: 0
    property var samples: null                                 // swap times of the burst that is running
    property int wait: 250                                     // ms to the next measurement: soon at first, then every half minute
    property int fits: 0

    function reset() { period = 0; anchor = 0; aim = 0; samples = null; wait = 250; fits = 0; if (running) calibrate.restartIn(400); }
    onRunningChanged: {
        clock.stop(); calibrate.stop(); samples = null; last = 0; fired = 0; aim = 0; anchor = 0; wait = 250;    // after a pause the phase is unknown: measure again
        if (running) { schedule(); calibrate.restartIn(period ? 100 : 700); }
    }
    onFpsChanged: aim = 0
    Component.onCompleted: if (running) { schedule(); calibrate.restartIn(700); }

    function schedule() {
        const now = Date.now();
        if (!period || !anchor) { clock.interval = Math.max(1, Math.round(1000/rate)); clock.restart(); return; }
        const step = every*period;
        aim += step;
        const off = .5*period;                                 // half way between two refreshes: furthest from the compositor taking the frame
        if (aim - lag < now + 1 || aim - lag > now + 1.5*step) aim = anchor + Math.ceil((now + 2 + lag - anchor - off)/period)*period + off;
        clock.interval = Math.max(1, Math.round(aim - lag - now));
        clock.restart();
    }
    Timer {
        id: clock
        onTriggered: {
            const n = Date.now(), even = 1/takt.rate, real_ = takt.last ? (n - takt.last)/1000 : 0;
            takt.last = n; takt.fired = n;
            takt.beat(real_ > 1.6*even ? Math.min(.1, real_) : real_ ? even : 0);      // a late beat catches up a little, never more than a tenth of a second
            takt.schedule();
        }
    }
    Timer {
        id: calibrate
        function restartIn(ms) { interval = ms; restart(); }
        onTriggered: { const w = takt.Window.window; if (!takt.running || !w) return; takt.samples = []; w.update(); restartIn(5000); }      // fit() sets the real next time; this one is for a burst that never ended
    }
    Connections {
        target: takt.Window.window
        enabled: takt.running
        function onFrameSwapped() {
            const t = Date.now();
            if (takt.samples) {
                takt.samples.push(t);
                if (takt.samples.length < 48) takt.Window.window.update(); else takt.fit();
            } else if (takt.fired) {
                const d = t - takt.fired; takt.fired = 0;
                if (d < 30) takt.lag += (d - takt.lag)*.08;
            }
        }
    }
    function fit() {
        const s = samples.slice(4); samples = null;            // the first frames of a burst are not at full pace yet
        const d = s.slice(1).map((t, i) => t - s[i]), med = d.slice().sort((a, b) => a - b)[d.length >> 1];
        const ok = d.filter(x => x > .5*med && x < 1.5*med);
        if (ok.length < 30) return;
        let T = ok.reduce((a, b) => a + b, 0)/ok.length;
        if (T < 2 || T > 45) return;                           // not throttled by a display (or a very slow one): keep what we have
        const phase = f => { let sum = 0, k = 0; for (let i = 0; i < s.length; i++) { k = Math.round((s[i] - s[0])/f); sum += s[i] - k*f; } return sum/s.length; };
        if (period && Math.abs(T - period) < .04*period) {     // the same display as before
            T = (period*Math.min(fits, 4) + T)/(Math.min(fits, 4) + 1);
            if (anchor) {                                      // the long distance to the last measurement gives the length much better
                const gap = phase(T) - anchor, k = Math.round(gap/T);
                if (k > 0 && Math.abs(gap - k*T) < .42*T) T = gap/k;
            }
            fits++;
        } else { if (period) wait = 250; fits = 1; }           // the first time, or another refresh rate: look again soon
        calibrate.restartIn(wait); wait = Math.min(30000, wait*3);
        period = T; anchor = phase(T); aim = 0;
    }
}
