import { useState } from "react";
import LoopXButton from "./LoopXButton.jsx";
import SlidingY from "./SlidingY.jsx";
import GridFitBox from "./GridFitBox.jsx";

function Panel({ fit, ...props }) {
    return fit ? <GridFitBox {...props} /> : <div {...props} />;
}

export default function Dropdown({
    label,
    up = false,
    className = "",
    theme = "",
    panelClassName = "",
    fit = false,
    children,
}) {
    const [open, setOpen] = useState(false);
    const panel = (
        <Panel
            fit={fit}
            className={`cell scrollable dropdown__panel ${theme} ${panelClassName}`
                .replace(/\s+/g, " ")
                .trim()}
        >
            {children}
        </Panel>
    );

    return (
        <div className={`dropdown${up ? " dropdown--up" : ""} ${className}`.trim()}>
            <LoopXButton
                text={label}
                className="cell h1u b"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
            />
            <SlidingY open={open}>
                {/* fixed-height (fit) panels need a slot so the row can collapse */}
                {fit ? <div className="sliding-y__slot">{panel}</div> : panel}
            </SlidingY>
        </div>
    );
}
