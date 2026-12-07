import { useRef } from "react";
import { useGridFitCells } from "../hooks/useGridFitCells.js";

/**
 * Slide title in its 2-cell-tall bordered box (see .header in global.css).
 * The box width follows the title's length, rounded up to whole grid
 * cells — published as --title-cells and multiplied by --grid-size in CSS.
 */
export default function TitleBox({ title, isOpen }) {
    const h1Ref = useRef(null);
    const cells = useGridFitCells(h1Ref);

    return (
        <div className="header" style={{ "--title-cells": cells }}>
            <div className={`sliding-x${isOpen ? " is-visible" : ""}`}>
                <h1 ref={h1Ref}>{title}</h1>
            </div>
        </div>
    );
}
