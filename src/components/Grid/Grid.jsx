import { useEffect, useRef } from "react";
import "./Grid.css";
import {
    computeGridMetrics,
    publishGridCssVars,
    makeGridCells,
    getTargetRows,
} from "../../utils/grid.js";
import { createLoadingScene, drawLoadingScene } from "./loadingScene.js";
import {
    loadImage,
    buildLoadedLayers,
    buildIdleCanvas,
    buildSharpCanvas,
    drawLoadedScene,
    pickLayerGroup,
} from "./loadedScene.js";
import { now, easeOutCubic, clamp01 } from "./mathUtils.js";

const MIN_LOADING_MS = 2000;
const TRANSITION_MS = 900;

const AMBIENT_QUERY = "(hover: none) and (pointer: coarse)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const AMBIENT_FADE_IN_MS = 1400;

function matches(query) {
    return typeof window !== "undefined" && !!window.matchMedia
        ? window.matchMedia(query).matches
        : false;
}

function bakeLayers(image, artwork, state) {
    const layers = buildLoadedLayers(
        image,
        artwork,
        state.width,
        state.height,
    );
    layers.idle = buildIdleCanvas(layers, state);

    layers.sharp = state.ambient ? buildSharpCanvas(layers, state) : null;
    return layers;
}

export default function Grid({
    artwork,
    opacity = 1,
    enabled = true,
    animate = true,
    onLoaded,
}) {
    const canvasRef = useRef(null);
    const mountedAtRef = useRef(now());
    const enabledRef = useRef(enabled);
    const animateRef = useRef(animate);
    const requestStaticDrawRef = useRef(() => {});
    const stateRef = useRef({
        width: 0,
        height: 0,
        cells: [],
        pointer: null,
        frame: null,
        phase: "loading",
        loadingScene: null,
        loadedLayers: null,
        transitionStart: 0,
        ambient: matches(AMBIENT_QUERY),
        reducedMotion: matches(REDUCED_MOTION_QUERY),
        ambientStart: 0,
        ambientTime: 0,
        ambientAmp: 0,
    });

    useEffect(() => {
        enabledRef.current = enabled;
        animateRef.current = animate;
        if (enabled) requestStaticDrawRef.current();
    }, [enabled, animate]);

    useEffect(() => {
        let cancelled = false;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d", { alpha: false });
        const state = stateRef.current;

        function layout() {
            resizeCanvas(canvas, ctx, state);
            state.cells = makeCells(state);
            state.loadingScene = createLoadingScene(state.cells.length);
        }

        function render() {
            if (state.phase === "loading") {
                drawLoadingScene(ctx, state);
                return;
            }

            if (state.phase === "transitioning") {
                const progress = Math.min(
                    1,
                    (now() - state.transitionStart) / TRANSITION_MS,
                );

                drawLoadingScene(ctx, state);
                drawLoadedScene(ctx, state, easeOutCubic(progress));

                if (progress >= 1) {
                    state.phase = "loaded";
                    state.ambientStart = now();
                    onLoaded?.();
                }
                return;
            }

            if (state.ambient) updateAmbientClock();
            drawLoadedScene(ctx, state);
        }

        function updateAmbientClock() {
            if (state.reducedMotion) {
                state.ambientTime = 0;
                state.ambientAmp = 1;
                return;
            }
            const elapsed = now() - state.ambientStart;
            state.ambientTime = elapsed / 1000;
            state.ambientAmp = easeOutCubic(
                clamp01(elapsed / AMBIENT_FADE_IN_MS),
            );
        }

        function shouldKeepAnimating() {
            if (state.phase !== "loaded") return true;
            return (
                state.ambient &&
                !state.reducedMotion &&
                enabledRef.current &&
                animateRef.current &&
                !!state.loadedLayers?.sharp
            );
        }

        function loop() {
            render();
            state.frame = shouldKeepAnimating()
                ? requestAnimationFrame(loop)
                : null;
        }

        function startLoop() {
            if (!state.frame) state.frame = requestAnimationFrame(loop);
        }

        function requestStaticDraw() {
            if (state.phase !== "loaded" || state.frame) return;
            if (shouldKeepAnimating()) {
                startLoop();
                return;
            }
            state.frame = requestAnimationFrame(() => {
                state.frame = null;
                render();
            });
        }

        async function load() {
            state.phase = "loading";
            layout();
            startLoop();

            if (!artwork || !artwork.imageUrl) return;

            const image = await loadImage(artwork.imageUrl);
            if (cancelled) return;

            state.loadedLayers = bakeLayers(image, artwork, state);

            const remaining = Math.max(
                0,
                MIN_LOADING_MS - (now() - mountedAtRef.current),
            );
            state.minWaitTimer = setTimeout(() => {
                if (cancelled) return;
                state.transitionStart = now();
                state.phase = "transitioning";
                startLoop();
            }, remaining);
        }

        function onResize() {
            clearTimeout(state.resizeTimer);
            state.resizeTimer = setTimeout(async () => {
                const needsRebuild =
                    (state.phase === "loaded" ||
                        state.phase === "transitioning") &&
                    artwork?.imageUrl;
                layout();

                if (!needsRebuild) return;

                const image = await loadImage(artwork.imageUrl).catch(
                    () => null,
                );
                if (cancelled || !image) return;
                state.loadedLayers = bakeLayers(image, artwork, state);
                render();
                requestStaticDraw();
            }, 120);
        }

        function onPointerMove(event) {
            if (state.ambient) return;
            state.pointer = { x: event.clientX, y: event.clientY };
            if (!enabledRef.current || !animateRef.current) return;
            requestStaticDraw();
        }

        function onPointerLeave() {
            if (state.ambient) return;
            state.pointer = null;
            if (!enabledRef.current || !animateRef.current) return;
            requestStaticDraw();
        }

        requestStaticDrawRef.current = requestStaticDraw;

        const ambientMql = window.matchMedia?.(AMBIENT_QUERY);
        const motionMql = window.matchMedia?.(REDUCED_MOTION_QUERY);

        function onCapabilitiesChange() {
            const wasAmbient = state.ambient;
            state.ambient = !!ambientMql?.matches;
            state.reducedMotion = !!motionMql?.matches;
            state.pointer = null;
            if (state.ambient && !wasAmbient) state.ambientStart = now();

            if (state.ambient !== wasAmbient) onResize();
            requestStaticDraw();
        }

        ambientMql?.addEventListener?.("change", onCapabilitiesChange);
        motionMql?.addEventListener?.("change", onCapabilitiesChange);

        load().catch(() => {
            if (cancelled) return;
            state.phase = "loaded";
            onLoaded?.();
        });

        window.addEventListener("resize", onResize);
        window.addEventListener("pointermove", onPointerMove);

        document.addEventListener("pointerleave", onPointerLeave);

        return () => {
            cancelled = true;
            requestStaticDrawRef.current = () => {};
            window.removeEventListener("resize", onResize);
            window.removeEventListener("pointermove", onPointerMove);
            document.removeEventListener("pointerleave", onPointerLeave);
            ambientMql?.removeEventListener?.("change", onCapabilitiesChange);
            motionMql?.removeEventListener?.("change", onCapabilitiesChange);
            if (state.frame) {
                cancelAnimationFrame(state.frame);
                state.frame = null;
            }
            clearTimeout(state.resizeTimer);
            clearTimeout(state.minWaitTimer);
        };
    }, [artwork]);

    return (
        <canvas
            ref={canvasRef}
            className="grid-canvas"
            style={{
                opacity,
                transition: "opacity 0.15s linear",
                pointerEvents: enabled ? "auto" : "none",
                display: enabled ? "block" : "none",
            }}
            aria-hidden="true"
        />
    );
}

function resizeCanvas(canvas, ctx, state) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;

    state.width = width;
    state.height = height;

    const metrics = computeGridMetrics(width, height, getTargetRows(width));
    const { cellSize, rows, cols, offsetX } = metrics;

    state.cellSize = cellSize;
    state.rows = rows;
    state.cols = cols;
    state.offsetX = offsetX;

    publishGridCssVars(metrics);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function makeCells(state) {
    const { width, height, cellSize, cols, rows, offsetX } = state;

    return makeGridCells(width, height, cellSize, offsetX, rows, cols).map(
        (cell) => ({
            ...cell,
            group: pickLayerGroup(cell.row, cell.col),
        }),
    );
}
