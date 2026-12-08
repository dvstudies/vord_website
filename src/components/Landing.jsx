import { useState } from "react";
import Grid from "./Grid/Grid.jsx";
import Brand from "./Brand.jsx";
import LoopXButton from "./LoopXButton.jsx";
import SlidingY from "./SlidingY.jsx";
import { parseFrontmatter, inline } from "../utils/parseMarkdown.js";

import "./Landing.css";

const newsModules = import.meta.glob("../content/news.md", {
    query: "?raw",
    import: "default",
    eager: true,
});

// Slide 0 of the Stack. `visible` comes from the stack itself
// (useStackScroll's coverIdx): it stays true while any part of the
// landing can still be seen — including mid-way through the next
// slide's entrance — and flips false only once that slide has fully
// settled over it. That's what turns the canvas's redraw work off
// (and back on) without a separate scroll listener.
export default function Landing({ artwork, visible = true, setLoaded }) {
    return (
        <>
            <Grid
                artwork={artwork}
                opacity={1}
                enabled={visible}
                onLoaded={() => setLoaded(true)}
            />
            <Brand opacity={1} />
            {artwork && <Credits artwork={artwork} />}
            <News />
        </>
    );
}

function Credits({ artwork }) {
    const [open, setOpen] = useState(false);

    return (
        <div id="credits">
            <LoopXButton
                text="Credits"
                className="cell h1u b"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
            />
            <SlidingY open={open}>
                <div className="cell scrollable">
                    <p className="t-code">
                        {artwork?.meta?.title}
                        <br /> CREDITS: {artwork?.meta?.artist}, Wikipedia
                    </p>
                </div>
            </SlidingY>
        </div>
    );
}

// news.md body = one paragraph per item, each starting with `**date**`.
// Split into { date, text } so the dropdown can reuse the Programme
// tile typography (mono date column + Switzer title), see Workshop.css.
const NEWS_ITEM = /^\*\*(.+?)\*\*\s*([\s\S]*)$/;

function parseNews(body = "") {
    return body
        .replace(/\r\n?/g, "\n")
        .split(/\n\s*\n+/)
        .map((b) => b.trim().replace(/\n/g, " "))
        .filter(Boolean)
        .map((b) => {
            const m = b.match(NEWS_ITEM);
            return m ? { date: m[1], text: m[2] } : { date: "", text: b };
        });
}

function News() {
    const [open, setOpen] = useState(false);
    const newsMd = Object.values(newsModules)[0] ?? "";
    const { body } = parseFrontmatter(newsMd);
    const items = parseNews(body);

    return (
        <div id="news">
            <LoopXButton
                text="News"
                className="cell h1u b"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
            />
            <SlidingY open={open}>
                <div className="cell scrollable news-list">
                    {items.map((it, k) => (
                        <div
                            key={k}
                            className="news-item"
                        >
                            <span className="news-item__date">{it.date}</span>
                            <p
                                className="news-item__text"
                                dangerouslySetInnerHTML={{
                                    __html: inline(it.text),
                                }}
                            />
                        </div>
                    ))}
                </div>
            </SlidingY>
        </div>
    );
}
