import { useState } from "react";
import LoopXButton from "./LoopXButton.jsx";
import SlidingY from "./SlidingY.jsx";

export default function Dropdown({
    label,
    up = false,
    className = "",
    theme = "",
    panelClassName = "",
    children,
}) {
    const [open, setOpen] = useState(false);

    return (
        <div className={`dropdown${up ? " dropdown--up" : ""} ${className}`.trim()}>
            <LoopXButton
                text={label}
                className="cell h1u b"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
            />
            <SlidingY open={open}>
                <div
                    className={`cell scrollable dropdown__panel ${theme} ${panelClassName}`
                        .replace(/\s+/g, " ")
                        .trim()}
                >
                    {children}
                </div>
            </SlidingY>
        </div>
    );
}
