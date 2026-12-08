// Single source of truth for the site's square grid.
//
// The grid is fit to the viewport in two steps:
//  1. Vertically: hold a fixed *row count* for the current breakpoint
//     (see GRID_ROWS) and divide the viewport height by it exactly —
//     cellSize * rows === height, so no row is ever clipped. This is a
//     ratio, not an absolute size: the cell size is whatever falls out
//     of "this viewport height split into N rows", not the other way
//     around.
//  2. Horizontally: using that exact cellSize, fit as many whole columns
//     as possible; whatever width is left over is split evenly as two
//     equally-clipped edge columns (left + right), centering the grid.
//
// Every grid on the site — the interactive landing canvas (in both its
// loading and loaded states) and the plain CSS background grids on the
// sections below it — must derive its cell size and horizontal offset
// from this same function so they always line up with each other.

// Target vertical row count per breakpoint. Desktop's 15 is the row
// count the current design (spacing, the .header/.content-body grid-unit
// layout, and the typographic scale below) was tuned against — on a
// "normal" ~1080px-tall desktop viewport that already works out to the
// same ~72px cell the site used before this was made explicit, so
// desktop shouldn't visibly move. Mobile's 24 gives phones a finer grid
// of their own instead of inheriting desktop-sized ~72px cells on a 6"
// screen — tablets intentionally still fall under "desktop" for now
// (mobile layout is being designed first, tablet comes after).
export const GRID_ROWS = {
    desktop: 15,
    mobile: 24,
};

// Below this viewport width, use the mobile row count. Portrait phones
// only for now — tablets (iPad mini portrait is already 744px wide)
// stay on the desktop grid until tablet layout is designed.
export const MOBILE_BREAKPOINT = 640;

// The cell size the current typographic scale (global.css, Brand.css,
// etc.) was designed against: GRID_ROWS.desktop rows at a "normal"
// desktop viewport height. --font-scale (below) is always this value
// divided into whatever cellSize actually gets computed, so a font size
// written as "looks right at a 72px cell" keeps that same *relative*
// size no matter which breakpoint's row count produced the current
// cellSize.
export const REFERENCE_CELL_SIZE = 72;

export function getTargetRows(width) {
    return width < MOBILE_BREAKPOINT ? GRID_ROWS.mobile : GRID_ROWS.desktop;
}

export function computeGridMetrics(
    width,
    height,
    targetRows = GRID_ROWS.desktop,
) {
    const rows = Math.max(1, Math.round(targetRows));
    // Round the cell size FIRST, then derive cols/offsetX from that same
    // rounded value. Deriving cols from the precise (unrounded) cellSize
    // while the canvas/CSS actually draw with the rounded one makes the
    // two drift apart as columns accumulate: e.g. at a 900px-tall mobile
    // viewport, 24 rows gives a precise cellSize of 37.5, rounded to 38 —
    // ten columns at 38px instead of 37.5px eats 5 extra px that the
    // left/right split never accounted for, leaving a left margin of 19px
    // but a real right margin of only 13px. Every right-anchored box
    // (nav, credits, participants, the title/text columns) was built
    // assuming the margin is the same on both sides, so that drift showed
    // up as the right edge of everything sitting off the grid. Rounding
    // first keeps cols/offsetX consistent with what's actually rendered,
    // so left and right margins can differ by at most the unavoidable
    // 1px of integer rounding.
    const cellSize = Math.max(1, Math.round(height / rows));
    const cols = Math.max(1, Math.floor(width / cellSize));
    const offsetX = Math.round((width - cols * cellSize) / 2);

    return { cellSize, rows, cols, offsetX };
}

// Publishes the current grid metrics as CSS custom properties on the root
// element, so plain CSS background-grids (see global.css) can stay in
// lockstep with the canvas grid without any JS wiring of their own.
// --font-scale is the ratio-to-reference described above: multiply any
// "tuned at 72px" font size by it (see global.css) to keep type
// proportionally consistent as the grid gets denser (mobile) or coarser.
export function publishGridCssVars(metrics) {
    const root = document.documentElement;
    root.style.setProperty("--grid-size", `${metrics.cellSize}px`);
    root.style.setProperty("--grid-offset-x", `${metrics.offsetX}px`);
    root.style.setProperty("--grid-rows", `${metrics.rows}`);
    root.style.setProperty(
        "--font-scale",
        `${metrics.cellSize / REFERENCE_CELL_SIZE}`,
    );
}

// Builds the shared cell-rectangle layout (position + size + row/col
// index) for a grid with the given metrics. Column index -1 and `cols`
// are the equally-clipped edge columns that absorb the horizontal
// leftover (offsetX on each side); every row spans a full, unclipped
// cellSize since rows * cellSize === height.
//
// Both the loading-state and loaded-state renderers (see
// components/Grid/loadingScene.js and loadedScene.js) build their
// per-cell animation state on top of this same layout, so switching
// between the two never shifts a single cell.
export function makeGridCells(width, height, cellSize, offsetX, rows, cols) {
    const cells = [];

    for (let row = 0; row < rows; row += 1) {
        const y = row * cellSize;
        const h = cellSize;

        for (let col = -1; col <= cols; col += 1) {
            let x = offsetX + col * cellSize;
            let w = cellSize;

            if (x < 0) {
                w += x;
                x = 0;
            }
            if (x + w > width) {
                w = width - x;
            }
            if (w <= 0) continue;

            cells.push({
                row,
                col,
                x,
                y,
                w,
                h,
                cx: x + w / 2,
                cy: y + h / 2,
            });
        }
    }

    return cells;
}

// Draws the grid lines for a given layout — used by every canvas grid on
// the site (the loading-state and loaded-state renderers in
// components/Grid/) so the lines always render identically between them.
export function drawGridLines(
    ctx,
    { width, height, cellSize, rows, cols, offsetX },
) {
    ctx.save();
    ctx.filter = "none";
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
    ctx.lineWidth = 1;

    for (let col = 0; col <= cols; col += 1) {
        const x = offsetX + col * cellSize;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
        ctx.stroke();
    }

    for (let row = 0; row <= rows; row += 1) {
        const y = row * cellSize;
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
        ctx.stroke();
    }

    ctx.restore();
}
