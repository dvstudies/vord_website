import { useCallback, useEffect, useRef, useState } from "react";
import {
    getScrollTop,
    getScrollerTop,
    getViewportHeight,
    onScroll as listenScroll,
    scrollToY,
} from "../utils/scroller.js";

const SNAP_IDLE_MS = 140;

const SNAP_EPSILON = 0.06;

const SNAP_SETTLE_MS = 500;

// Fraction of a slide the user must move toward a neighbor for the snap to
// complete the move in that direction (otherwise it falls back).
const SNAP_COMMIT = 0.25;

const ENTER_THRESHOLD = 0.1;

// A wheel event this long after the previous one starts a new gesture.
const WHEEL_GAP_MS = 120;

// A forward trackpad swipe must travel this far before it pages to the next
// slide (ignores light accidental touches).
const PAGE_MIN_PX = 12;

// Backward trackpad scrolling (forward swipes are paged one slide at a time;
// mouse wheels and touch keep native scrolling):
// fraction of the native distance each trackpad event scrolls...
const WHEEL_SPEED = 0.6;
// ...and how fast momentum fades once it starts (lower = shorter momentum).
const MOMENTUM_FADE_MS = 160;

// Mouse wheels report wheelDelta in multiples of 120 (or use line/page
// mode); trackpads report fine-grained pixel deltas.
function isMouseWheel(e) {
    if (e.deltaMode !== 0) return true;
    const wd = e.wheelDeltaY;
    return Boolean(wd) && wd % 120 === 0 && wd !== -3 * e.deltaY;
}

// Tags inner scroll boxes whose content overflows with `overflowing` (see
// global.css), and keeps the tag current as boxes or their content resize.
function watchOverflow(root) {
    const isBox = (el) => {
        const oy = getComputedStyle(el).overflowY;
        return oy === "auto" || oy === "scroll";
    };
    const mark = (el) =>
        el.classList.toggle(
            "overflowing",
            el.scrollHeight > el.clientHeight + 1,
        );
    const ro = new ResizeObserver((entries) => {
        for (const { target } of entries) {
            const box = isBox(target) ? target : target.parentElement;
            if (box && isBox(box)) mark(box);
        }
    });
    root.querySelectorAll("*").forEach((el) => {
        if (!isBox(el)) return;
        ro.observe(el);
        for (const child of el.children) ro.observe(child);
    });
    return () => ro.disconnect();
}

// True if the wheel target sits in an inner box that scrolls. That box keeps
// its native scrolling, and on desktop it stops at its ends (overscroll-
// behavior: none in global.css) rather than moving the page.
function inScrollBox(el) {
    for (; el && el.nodeType === 1; el = el.parentElement) {
        if (el.classList.contains("sections") || el === document.body) break;
        const oy = getComputedStyle(el).overflowY;
        if (
            (oy === "auto" || oy === "scroll") &&
            el.scrollHeight > el.clientHeight + 1
        )
            return true;
    }
    return false;
}

// A slide counts as "mostly covered" (pause its animations) past this point.
// Must be below 1 - SNAP_EPSILON: snap leaves near-aligned positions alone, and
// mobile URL-bar resizes shift progress, so exact 1 is often never reached.
const PAUSE_THRESHOLD = 0.85;

export function useStackScroll(slides, { onActiveChange } = {}) {
    const stageRef = useRef(null);
    const slideRefs = useRef([]);
    const lastNavId = useRef(undefined);
    const lastEnteredId = useRef(null);
    const [enteredId, setEnteredId] = useState(null);
    const lastCoverIdx = useRef(0);
    const [coverIdx, setCoverIdx] = useState(0);
    const lastPauseIdx = useRef(0);
    const [pauseIdx, setPauseIdx] = useState(0);
    // Set by scrollToId so nav jumps skip the forward cap until scroll rests.
    const navigating = useRef(false);

    useEffect(() => {
        const stage = stageRef.current;
        if (!stage || slides.length === 0) return;

        const segments = Math.max(1, slides.length - 1);
        let raf = 0;
        let settleTimer = 0;
        let snapping = false;
        // Slide the user last rested on. Manual scrolling forward is capped
        // at anchor + 1; backward is free.
        let anchor = 0;
        let lastTop = getScrollTop();
        let scrollDir = 0;

        function getProgress() {
            const vh = getViewportHeight();
            const rect = stage.getBoundingClientRect();
            const top = rect.top - getScrollerTop();
            const scrollable = rect.height - vh;
            const progress =
                scrollable > 0
                    ? Math.min(1, Math.max(0, -top / scrollable))
                    : 0;
            return { rect, top, scrollable, progress };
        }

        function update() {
            raf = 0;
            const { top, progress } = getProgress();
            const vh = getViewportHeight();
            const vw = window.innerWidth;

            let activeIdx = 0;
            let settledIdx = 0;
            let fullyCoveredIdx = 0;
            let mostlyCoveredIdx = 0;
            slideRefs.current.forEach((el, i) => {
                if (!el || i === 0) return;
                const segProgress = Math.min(
                    1,
                    Math.max(0, progress * segments - (i - 1)),
                );
                if (segProgress > 0) activeIdx = i;
                if (segProgress >= ENTER_THRESHOLD) settledIdx = i;
                if (segProgress >= 1) fullyCoveredIdx = i;
                if (segProgress >= PAUSE_THRESHOLD) mostlyCoveredIdx = i;
                const offset = 1 - segProgress;
                const axis = slides[i].axis;
                el.style.transform =
                    axis === "horizontal"
                        ? `translate3d(${offset * vw}px, 0, 0)`
                        : `translate3d(0, ${offset * vh}px, 0)`;
            });

            const engaged = top <= vh * 0.45;
            const navId = engaged ? (slides[activeIdx]?.id ?? null) : null;
            if (navId !== lastNavId.current) {
                lastNavId.current = navId;
                onActiveChange?.(navId);
            }

            if (fullyCoveredIdx !== lastCoverIdx.current) {
                lastCoverIdx.current = fullyCoveredIdx;
                setCoverIdx(fullyCoveredIdx);
            }

            if (mostlyCoveredIdx !== lastPauseIdx.current) {
                lastPauseIdx.current = mostlyCoveredIdx;
                setPauseIdx(mostlyCoveredIdx);
            }

            const nextEnteredId = engaged
                ? (slides[settledIdx]?.id ?? null)
                : null;
            if (nextEnteredId !== lastEnteredId.current) {
                lastEnteredId.current = nextEnteredId;
                setEnteredId(nextEnteredId);
            }
        }

        function currentStep() {
            const { scrollable, progress } = getProgress();
            return scrollable > 0 ? progress * segments : 0;
        }

        function capForward() {
            if (navigating.current) return;
            const { top, scrollable, progress } = getProgress();
            if (scrollable <= 0 || progress * segments <= anchor + 1) return;
            const docTop = top + getScrollTop();
            scrollToY(
                docTop + ((anchor + 1) / segments) * scrollable,
                "instant",
            );
        }

        // A new gesture (touch, or a fresh wheel/trackpad swipe) re-anchors
        // on the slide currently in view, so it may advance one more slide.
        function newGesture() {
            if (!navigating.current) anchor = Math.round(currentStep());
        }

        // Trackpads keep firing wheel events after a swipe (momentum). A new
        // swipe is detected by a pause between events, or by a clear jump
        // above the lowest delta seen while in momentum / held at the cap.
        // Once momentum is detected it sticks until a new swipe, so small
        // wobbles in the hardware's momentum can't restart it at full speed.
        let lastWheelT = -Infinity;
        let lastD = 0;
        let decayRun = 0;
        let momentumT = null;
        let floorD = Infinity;
        // Whether the current gesture began over a scrolling text box. Decided
        // once per gesture: slides moving under a still cursor must not hand
        // a page scroll over to a box (or the reverse) halfway through.
        let gestureInBox = false;
        // Running target for mouse notches we scroll smoothly ourselves, so
        // notches arriving mid-animation add up instead of restarting.
        let mouseTargetY = null;
        // Trackpad forward swipes are paged like a mouse wheel: one swipe
        // plays one smooth move to the next slide, the rest of the swipe
        // (and its momentum) is ignored. pageTarget = slide being moved to.
        let pagedThisSwipe = false;
        let swipeSum = 0;
        let pageTarget = null;
        function pageForward() {
            const { top, scrollable } = getProgress();
            if (scrollable <= 0) return;
            const base = Math.max(Math.round(currentStep()), pageTarget ?? 0);
            const i = Math.min(base + 1, segments);
            if (i === pageTarget || i === Math.round(currentStep())) return;
            pageTarget = i;
            anchor = i;
            scrollToY(
                top + getScrollTop() + (i / segments) * scrollable,
                "smooth",
            );
        }
        function startSwipe(target) {
            newGesture();
            mouseTargetY = null;
            pagedThisSwipe = false;
            swipeSum = 0;
            gestureInBox = inScrollBox(target);
            lastD = 0;
            decayRun = 0;
            momentumT = null;
            floorD = Infinity;
        }
        function onWheel(e) {
            if (e.ctrlKey) return;
            const d = Math.abs(e.deltaY);
            const mouse = isMouseWheel(e);
            if (
                e.timeStamp - lastWheelT > WHEEL_GAP_MS ||
                (d > floorD * 3 && d - floorD > 20)
            )
                startSwipe(e.target);
            lastWheelT = e.timeStamp;
            decayRun = d > 0 && d <= lastD ? decayRun + 1 : 0;
            lastD = d;
            if (!mouse && momentumT === null && decayRun >= 4)
                momentumT = e.timeStamp;
            const fade =
                momentumT === null
                    ? 1
                    : Math.exp(-(e.timeStamp - momentumT) / MOMENTUM_FADE_MS);
            // Keep the idle/snap timer from firing mid-gesture, but not for
            // momentum that has already faded out (let the snap happen).
            if (fade > 0.05) scheduleSnap();

            const atCap =
                !navigating.current &&
                e.deltaY > 0 &&
                anchor < segments &&
                currentStep() >= anchor + 1 - 0.001;
            if (momentumT !== null || atCap) floorD = Math.min(floorD, d);
            // A gesture that began in a box scrolls only that box.
            if (gestureInBox) return;
            // Swallow the leftover scroll once the next slide is in.
            if (atCap) {
                e.preventDefault();
                return;
            }

            if (Math.abs(e.deltaX) > d) return;
            const overBox = inScrollBox(e.target);
            // Mouse: native scrolling, unless a box has slid under the cursor
            // mid-gesture; then keep scrolling the page (smoothly) ourselves.
            if (mouse && !overBox) {
                mouseTargetY = null;
                return;
            }
            e.preventDefault();
            if (!mouse && e.deltaY > 0) {
                swipeSum += e.deltaY;
                if (
                    !pagedThisSwipe &&
                    !navigating.current &&
                    swipeSum > PAGE_MIN_PX
                ) {
                    pagedThisSwipe = true;
                    pageForward();
                }
                return;
            }
            // Trackpad: scroll a scaled, momentum-faded distance ourselves.
            if (fade <= 0.05) return; // faded-out momentum moves nothing
            const dy = mouse ? e.deltaY : e.deltaY * WHEEL_SPEED * fade;
            if (Math.abs(dy) < 0.5) return;
            let y =
                (mouse ? (mouseTargetY ?? getScrollTop()) : getScrollTop()) +
                dy;
            // Never step past the cap, even for one frame.
            if (dy > 0 && !navigating.current && anchor < segments) {
                const { top, scrollable } = getProgress();
                const capY =
                    top +
                    getScrollTop() +
                    ((anchor + 1) / segments) * scrollable;
                y = Math.min(y, capY);
            }
            if (mouse) mouseTargetY = y;
            scrollToY(y, mouse ? "smooth" : "instant");
        }

        // Scroll has been idle: remember where we are, then snap.
        function onIdle() {
            navigating.current = false;
            pageTarget = null;
            anchor = Math.round(currentStep());
            trySnap();
        }

        function trySnap() {
            if (snapping) return;
            const { top, scrollable, progress } = getProgress();
            if (scrollable <= 0 || progress <= 0 || progress >= 1) return;

            const step = progress * segments;
            // Snap in the direction of travel once past SNAP_COMMIT, so a
            // short swipe still completes the move to the next slide.
            const base = Math.floor(step);
            const frac = step - base;
            const nearest =
                scrollDir > 0
                    ? base + (frac > SNAP_COMMIT ? 1 : 0)
                    : scrollDir < 0
                      ? base + (frac > 1 - SNAP_COMMIT ? 1 : 0)
                      : Math.round(step);
            if (Math.abs(step - nearest) < SNAP_EPSILON) return;

            const docTop = top + getScrollTop();
            const targetY = docTop + (nearest / segments) * scrollable;

            anchor = nearest;
            snapping = true;
            scrollToY(targetY, "smooth");
            setTimeout(() => {
                snapping = false;
            }, SNAP_SETTLE_MS);
        }

        function scheduleSnap() {
            clearTimeout(settleTimer);
            settleTimer = setTimeout(onIdle, SNAP_IDLE_MS);
        }

        function onScroll() {
            const y = getScrollTop();
            if (!snapping && y !== lastTop) scrollDir = Math.sign(y - lastTop);
            capForward();
            // Read after the clamp so its pull-back doesn't flip direction.
            lastTop = getScrollTop();
            if (!raf) raf = requestAnimationFrame(update);
            scheduleSnap();
        }

        function onResize() {
            if (!raf) raf = requestAnimationFrame(update);
        }

        update();
        anchor = Math.round(currentStep());
        const stopOverflow = watchOverflow(stage);
        const stopListening = listenScroll(onScroll);
        window.addEventListener("resize", onResize);
        window.addEventListener("wheel", onWheel, { passive: false });
        window.addEventListener("touchstart", newGesture, { passive: true });
        return () => {
            if (raf) cancelAnimationFrame(raf);
            clearTimeout(settleTimer);
            stopListening();
            stopOverflow();
            window.removeEventListener("resize", onResize);
            window.removeEventListener("wheel", onWheel, { passive: false });
            window.removeEventListener("touchstart", newGesture, {
                passive: true,
            });
        };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [slides]);

    const scrollToId = useCallback(
        (navId, { instant = false } = {}) => {
            const stage = stageRef.current;
            if (!stage) return;
            const slideList = slides;
            const index = slideList.findIndex((s) => s.id === navId);
            if (index === -1) return;

            const segments = Math.max(1, slideList.length - 1);
            const vh = getViewportHeight();
            const docTop =
                stage.getBoundingClientRect().top -
                getScrollerTop() +
                getScrollTop();
            const stageHeight = stage.offsetHeight;
            const targetProgress = index / segments;
            const targetY = docTop + targetProgress * (stageHeight - vh);

            navigating.current = true;
            scrollToY(targetY, instant ? "instant" : "smooth");
        },
        [slides],
    );

    return { stageRef, slideRefs, scrollToId, enteredId, coverIdx, pauseIdx };
}
