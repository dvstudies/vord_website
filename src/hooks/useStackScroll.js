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

const ENTER_THRESHOLD = 0.1;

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

    useEffect(() => {
        const stage = stageRef.current;
        if (!stage || slides.length === 0) return;

        const segments = Math.max(1, slides.length - 1);
        let raf = 0;
        let settleTimer = 0;
        let snapping = false;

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

        function trySnap() {
            if (snapping) return;
            const { top, scrollable, progress } = getProgress();
            if (scrollable <= 0 || progress <= 0 || progress >= 1) return;

            const step = progress * segments;
            const nearest = Math.round(step);
            if (Math.abs(step - nearest) < SNAP_EPSILON) return;

            const docTop = top + getScrollTop();
            const targetY = docTop + (nearest / segments) * scrollable;

            snapping = true;
            scrollToY(targetY, "smooth");
            setTimeout(() => {
                snapping = false;
            }, SNAP_SETTLE_MS);
        }

        function scheduleSnap() {
            clearTimeout(settleTimer);
            settleTimer = setTimeout(trySnap, SNAP_IDLE_MS);
        }

        function onScroll() {
            if (!raf) raf = requestAnimationFrame(update);
            scheduleSnap();
        }

        function onResize() {
            if (!raf) raf = requestAnimationFrame(update);
        }

        update();
        const stopListening = listenScroll(onScroll);
        window.addEventListener("resize", onResize);
        return () => {
            if (raf) cancelAnimationFrame(raf);
            clearTimeout(settleTimer);
            stopListening();
            window.removeEventListener("resize", onResize);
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

            scrollToY(targetY, instant ? "instant" : "smooth");
        },
        [slides],
    );

    return { stageRef, slideRefs, scrollToId, enteredId, coverIdx, pauseIdx };
}
