export const GRID_ROWS = {
    desktop: 15,
    mobile: 24,
};

export const MOBILE_BREAKPOINT = 640;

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

    const cellSize = Math.max(1, Math.round(height / rows));
    const cols = Math.max(1, Math.floor(width / cellSize));
    const offsetX = Math.round((width - cols * cellSize) / 2);
    // Leftover space past the last grid line. Rounding the cell size means
    // rows * cellSize rarely equals the viewport height, so anything anchored
    // to the right/bottom edge must add these to land on a grid line.
    const rightGap = width - offsetX - cols * cellSize;
    const bottomGap = height - rows * cellSize;

    return { cellSize, rows, cols, offsetX, rightGap, bottomGap };
}

export function publishGridCssVars(metrics) {
    const root = document.documentElement;
    root.style.setProperty("--grid-size", `${metrics.cellSize}px`);
    root.style.setProperty("--grid-offset-x", `${metrics.offsetX}px`);
    root.style.setProperty("--grid-rows", `${metrics.rows}`);
    root.style.setProperty("--grid-cols", `${metrics.cols}`);
    root.style.setProperty("--grid-right-gap", `${metrics.rightGap}px`);
    root.style.setProperty("--grid-bottom-gap", `${metrics.bottomGap}px`);
    root.style.setProperty(
        "--font-scale",
        `${metrics.cellSize / REFERENCE_CELL_SIZE}`,
    );
}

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
