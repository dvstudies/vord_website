import { useRef } from "react";
import { inline } from "../utils/parseMarkdown.js";
import { loadWorkshop } from "../utils/content.js";
import { useSlideEntered } from "../hooks/SlideEnteredContext.js";
import { useLatchedTrue } from "../hooks/useLatchedTrue.js";
import LoopXButton from "./ui/LoopXButton.jsx";
import TitleBox from "./ui/TitleBox.jsx";
import { useTileRows } from "../hooks/useTileRows.js";

import "./Workshop.css";

const workshop = loadWorkshop();

const SLOT = {
    title: [0, "var(--title-cells)", 0, 2],
    date: [0, 3, 2, 3],
    time: [0, 3, 5, 1],
    place: [0, 3, 6, 2],
    question: [3, 6, 2, 4],
    desc: [
        [3, 6, 6, 3],
        [3, 6, 9, 4],
        [0, 3, 8, 4],
    ],
    progLabel: [9, 6, 2, 1],
    prog: [
        [9, 6, 3, 1],
        [9, 6, 4, 2],
        [9, 6, 6, 2],
        [9, 6, 8, 1],
        [15, 6, 1, 4],
        [15, 6, 5, 1],
        [15, 6, 6, 2],
        [15, 6, 8, 1],
    ],
    register: [9, 12, 9, 1],
    note: [17, 3, 10, 1],
};

const TITLE_MAX_CELLS = 15;

function place([c, w, r, h]) {
    return {
        gridColumn: `${c + 1} / span ${w}`,
        gridRow: `${r + 1} / span ${h}`,
    };
}

function Html({ as: Tag = "p", text, ...rest }) {
    return (
        <Tag
            dangerouslySetInnerHTML={{ __html: inline(text) }}
            {...rest}
        />
    );
}

export default function Workshop() {
    const { meta, date, times, question, description, programme } = workshop;
    const entered = useSlideEntered();
    const isOpen = useLatchedTrue(entered);
    const boardRef = useRef(null);
    useTileRows(boardRef);

    let i = 0;
    // `fit`: in the stacked phone layout the tile's height snaps to whole
    // grid cells around its text (see useTileRows)
    const tile = (slot, className, fit = false) => ({
        className: `ws-tile no-scrollbar reveal ${className}`,
        style: { ...(slot ? place(slot) : {}), "--i": i++ },
        ...(fit ? { "data-fit": "" } : {}),
    });

    return (
        <div className={`ws fill${isOpen ? " is-revealed" : ""}`}>
            <div
                ref={boardRef}
                className="ws-board no-scrollbar"
            >
                <TitleBox
                    title={meta.title}
                    isOpen={isOpen}
                    max={TITLE_MAX_CELLS}
                    {...tile(SLOT.title, "ws-title")}
                />

                <div className="ws-date-time">
                    {date && (
                        <div {...tile(SLOT.date, "ws-date")}>
                            <span className="t-mono">{date.weekday}</span>
                            <span className="ws-date__day">{date.day}</span>
                            <span className="t-mono">
                                {date.month} {date.year}
                            </span>
                        </div>
                    )}

                    {times.length > 0 && (
                        <div {...tile(SLOT.time, "ws-time")}>
                            {times.map((t, k) => (
                                <span
                                    key={k}
                                    className="t-mono"
                                >
                                    {t}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {(meta.venue || meta.room) && (
                    <div {...tile(SLOT.place, "ws-place")}>
                        <p>{meta.venue}</p>
                        <p className="t-mono">{meta.room}</p>
                    </div>
                )}

                {meta.note && (
                    <div {...tile(SLOT.note, "ws-note")}>
                        <p className="t-mono">{meta.note}</p>
                    </div>
                )}

                {question && (
                    <div {...tile(SLOT.question, "ws-question", true)}>
                        <Html text={question} />
                    </div>
                )}

                {description.map((p, k) => (
                    <div
                        key={`d${k}`}
                        {...tile(SLOT.desc[k], "ws-desc", true)}
                    >
                        <Html text={p} />
                    </div>
                ))}

                {programme.length > 0 && (
                    <div {...tile(SLOT.progLabel, "ws-prog-label", true)}>
                        <h2>Programme</h2>
                    </div>
                )}

                {programme.map((item, k) => (
                    <div
                        key={`p${k}`}
                        {...tile(
                            SLOT.prog[k],
                            `ws-prog agenda${item.details.length === 0 ? " ws-prog--short" : ""}`,
                            true,
                        )}
                    >
                        <span className="agenda__time t-mono">{item.time}</span>
                        <div>
                            <Html
                                className="ws-prog__title"
                                text={item.title}
                            />
                            {item.details.map((d, j) => (
                                <Html
                                    key={j}
                                    className="agenda__text"
                                    text={d}
                                />
                            ))}
                        </div>
                    </div>
                ))}

                {meta.register && (
                    <a
                        {...tile(SLOT.register, "b ws-register clickable")}
                        aria-label="Register (opens the registration form)"
                        href={meta.register}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <LoopXButton
                            text="Register"
                            as="span"
                            className="ws-register__loop"
                        />
                    </a>
                )}
            </div>
        </div>
    );
}
