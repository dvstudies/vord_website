import Grid from "./Grid/Grid.jsx";
import Brand from "./Brand.jsx";
import Dropdown from "./ui/Dropdown.jsx";
import { inline } from "../utils/parseMarkdown.js";
import { loadNews } from "../utils/content.js";

import "./Landing.css";

const news = loadNews();

export default function Landing({
    artwork,
    visible = true,
    active = true,
    setLoaded,
}) {
    return (
        <>
            <Grid
                artwork={artwork}
                enabled={visible}
                animate={active}
                onLoaded={() => setLoaded(true)}
            />
            <Brand />
            {artwork && <Credits artwork={artwork} />}
            <News />
        </>
    );
}

function Credits({ artwork }) {
    return (
        <Dropdown
            label="Credits"
            className="credits"
            up
        >
            <p className="t-code">
                {artwork.meta?.title}
                <br /> CREDITS: {artwork.meta?.artist}, Wikipedia
            </p>
        </Dropdown>
    );
}

function News() {
    return (
        <Dropdown
            label="News"
            className="news"
            panelClassName="news__list"
        >
            {news.map((item, k) => (
                <div
                    key={k}
                    className="news__item agenda"
                >
                    <span className="agenda__time t-mono">{item.date}</span>
                    <p
                        className="agenda__text"
                        dangerouslySetInnerHTML={{ __html: inline(item.text) }}
                    />
                </div>
            ))}
        </Dropdown>
    );
}
