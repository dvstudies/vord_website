import workshopMd from "../content/workshop.md?raw";
import { parseFrontmatter, inline } from "../utils/parseMarkdown.js";
import { useSlideEntered } from "../hooks/SlideEnteredContext.jsx";
import { useLatchedTrue } from "../hooks/useLatchedTrue.js";
import LoopXButton from "./LoopXButton.jsx";
import { useRef } from "react";
import { useGridFitCells } from "../hooks/useGridFitCells.js";

import "./Workshop.css";

// ── Content ───────────────────────────────────────────────────────────
// workshop.md = frontmatter (title, date, time, venue, room, note,
// register) + three `## ` sections: Question, Description, Programme.
// Programme items start with a line `**time** — Title`; every line/block
// after it (until the next `**time** —`) is that item's detail text.

const MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function splitSections(body) {
    const sections = {};
    body.replace(/\r\n?/g, "\n")
        .split(/^## /m)
        .slice(1)
        .forEach((chunk) => {
            const nl = chunk.indexOf("\n");
            const key = chunk.slice(0, nl).trim().toLowerCase();
            sections[key] = chunk.slice(nl + 1).trim();
        });
    return sections;
}

const paragraphs = (text = "") =>
    text
        .split(/\n\s*\n+/)
        .map((b) => b.trim().replace(/\n/g, " "))
        .filter(Boolean);

const ITEM_START = /^\*\*(.+?)\*\*\s*[—–-]+\s*(.+)$/;

function parseProgramme(text = "") {
    const items = [];
    text.split("\n").forEach((raw) => {
        const line = raw.trim();
        const m = line.match(ITEM_START);
        if (m) {
            items.push({ time: m[1], title: m[2], details: [] });
        } else if (line && items.length) {
            items[items.length - 1].details.push(line);
        }
    });
    return items;
}

function parseDate(iso = "") {
    const [y, m, d] = iso.split("-").map(Number);
    if (!y) return null;
    const date = new Date(Date.UTC(y, m - 1, d));
    return {
        day: String(d),
        month: MONTHS[m - 1],
        year: String(y),
        weekday: WEEKDAYS[date.getUTCDay()],
    };
}

// ── Layout ────────────────────────────────────────────────────────────
// Every tile is placed on the site grid in whole cells: [col, width, row,
// height], 0-based inside the 21 × 13 board (grid columns 2–22, rows 1–13,
// same left edge as every other slide's .header). See Workshop.css.
// Empty cells are intentional — the bare grid shows through like on the
// flyer.
const SLOT = {
    title: [0, 15, 0, 2],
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
    // one slot per programme item, in programme order — two staggered
    // 6-cell columns: the right one starts a row higher, right under
    // the title's end
    prog: [
        [9, 6, 3, 1], // 9:30 welcome
        [9, 6, 4, 2], // 10:00 talk
        [9, 6, 6, 2], // 10:20 roundtable 1
        [9, 6, 8, 1], // 11:00 coffee
        [15, 6, 1, 4], // 11:15 perception → reasoning
        [15, 6, 5, 1], // 13:00 lunch
        [15, 6, 6, 2], // 14:00 roundtable 2
        [15, 6, 8, 1], // 15:00 closing
    ],
    // one-row looping strip right under the programme, spanning both
    // columns; the public/stream note hangs off it, one row lower
    register: [9, 12, 9, 1],
    note: [17, 3, 10, 1],
};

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
    const { meta, body } = parseFrontmatter(workshopMd);
    const sections = splitSections(body);
    const question = paragraphs(sections.question).join(" ");
    const desc = paragraphs(sections.description);
    const programme = parseProgramme(sections.programme);
    const date = parseDate(meta.date);

    const entered = useSlideEntered();
    const isOpen = useLatchedTrue(entered);

    // Title box width = title length rounded up to whole cells, capped at
    // the 15 cells free before the right programme column (SLOT.title).
    const titleRef = useRef(null);
    const titleCells = useGridFitCells(titleRef, { max: SLOT.title[1] });

    // Running index → staggered reveal (see --i in Workshop.css).
    let i = 0;
    const tile = (slot, extra = {}) => ({
        style: { ...(slot ? place(slot) : {}), "--i": i++ },
        ...extra,
    });

    return (
        <div className={`ws${isOpen ? " is-open" : ""}`}>
            <div className="ws-board">
                <div
                    {...tile([
                        SLOT.title[0],
                        titleCells,
                        SLOT.title[2],
                        SLOT.title[3],
                    ])}
                    className="ws-tile ws-title"
                >
                    <div className={`sliding-x${isOpen ? " is-visible" : ""}`}>
                        <h1 ref={titleRef}>{meta.title}</h1>
                    </div>
                </div>

                {/* Grouped so the mobile fallback can lay date + time out
                    as a two-column row (date left, start/end stacked
                    right) without disturbing their own independent
                    grid-column/row placement on the desktop board — see
                    .ws-date-time's display: contents in Workshop.css. */}
                <div className="ws-date-time">
                    {date && (
                        <div
                            {...tile(SLOT.date)}
                            className="ws-tile ws-date"
                        >
                            <span className="ws-mono">{date.weekday}</span>
                            <span className="ws-date__day">{date.day}</span>
                            <span className="ws-mono">
                                {date.month} {date.year}
                            </span>
                        </div>
                    )}

                    {meta.time && (
                        <div
                            {...tile(SLOT.time)}
                            className="ws-tile ws-time"
                        >
                            {meta.time.split(/[–-]/).map((t, k) => (
                                <span
                                    key={k}
                                    className="ws-mono"
                                >
                                    {t.trim()}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {(meta.venue || meta.room) && (
                    <div
                        {...tile(SLOT.place)}
                        className="ws-tile ws-place"
                    >
                        <p>{meta.venue}</p>
                        <p className="ws-mono">{meta.room}</p>
                    </div>
                )}

                {meta.note && (
                    <div
                        {...tile(SLOT.note)}
                        className="ws-tile ws-note"
                    >
                        <p className="ws-mono">{meta.note}</p>
                    </div>
                )}

                {question && (
                    <div
                        {...tile(SLOT.question)}
                        className="ws-tile ws-question"
                    >
                        <Html text={question} />
                    </div>
                )}

                {desc.map((p, k) => (
                    <div
                        key={`d${k}`}
                        {...tile(SLOT.desc[k])}
                        className="ws-tile ws-desc"
                    >
                        <Html text={p} />
                    </div>
                ))}

                {programme.length > 0 && (
                    <div
                        {...tile(SLOT.progLabel)}
                        className="ws-tile ws-prog-label"
                    >
                        <h2>Programme</h2>
                    </div>
                )}

                {programme.map((it, k) => (
                    <div
                        key={`p${k}`}
                        {...tile(SLOT.prog[k])}
                        className={`ws-tile ws-prog${
                            it.details.length === 0 ? " ws-prog--short" : ""
                        }`}
                    >
                        <span className="ws-mono ws-prog__time">{it.time}</span>
                        <div className="ws-prog__body">
                            <Html
                                className="ws-prog__title"
                                text={it.title}
                            />
                            {it.details.map((d, j) => (
                                <Html
                                    key={j}
                                    className="ws-prog__detail"
                                    text={d}
                                />
                            ))}
                        </div>
                    </div>
                ))}

                {meta.register && (
                    <a
                        {...tile(SLOT.register)}
                        className="ws-tile ws-ink ws-register clickable"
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
