import { useLayoutEffect } from "react";

// Keep in sync with the stacked phone layout block in styles/device.css.
const STACKED_QUERY = "(max-aspect-ratio: 23/15) and (max-width: 640px)";

// Snaps every `[data-fit]` tile inside `boardRef` to a whole number of grid
// cells around its natural content height, published as `--fit-rows`.
// The CSS only applies it in the stacked phone layout; on desktop the tiles
// keep their fixed grid slots.
export function useTileRows(boardRef) {
    useLayoutEffect(() => {
        const board = boardRef.current;
        if (!board) return;
        const mql = window.matchMedia(STACKED_QUERY);

        function measure() {
            const tiles = [...board.querySelectorAll("[data-fit]")];
            if (!mql.matches) {
                tiles.forEach((t) => t.style.removeProperty("--fit-rows"));
                return;
            }
            const grid = parseFloat(
                getComputedStyle(document.documentElement).getPropertyValue("--grid-size"),
            );
            if (!grid) return;

            // read all natural heights in one pass, then write
            board.classList.add("ws-measuring");
            const heights = tiles.map((t) => t.offsetHeight);
            board.classList.remove("ws-measuring");

            tiles.forEach((t, k) => {
                const rows = Math.max(1, Math.ceil(heights[k] / grid - 0.02));
                t.style.setProperty("--fit-rows", rows);
            });
        }

        measure();
        // the board's width follows the grid, so this also catches grid changes
        const ro = new ResizeObserver(measure);
        ro.observe(board);
        mql.addEventListener?.("change", measure);
        document.fonts?.ready.then(measure);
        return () => {
            ro.disconnect();
            mql.removeEventListener?.("change", measure);
        };
    }, [boardRef]);
}
