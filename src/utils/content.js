import missionMd from "../content/mission.md?raw";
import about1Md from "../content/about_1.md?raw";
import about2Md from "../content/about_2.md?raw";
import newsMd from "../content/news.md?raw";
import workshopMd from "../content/workshop.md?raw";
import {
    paragraphs,
    parseDate,
    parseFrontmatter,
    parseJSONLoose,
    parseMarkdown,
    splitSections,
} from "./parseMarkdown.js";

const BASE = import.meta.env.BASE_URL;

const blogModules = import.meta.glob("../content/blog/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
});

const blogImages = import.meta.glob("../content/blog/imgs/*", {
    eager: true,
    import: "default",
});

function resolveImage(filename) {
    if (!filename) return null;
    const match = Object.entries(blogImages).find(([path]) =>
        path.endsWith(`/${filename}`),
    );
    if (match) return match[1];
    return `${BASE}${String(filename).replace(/^\/+/, "")}`;
}

function parseList(raw, field) {
    if (!raw) return [];
    try {
        return parseJSONLoose(raw);
    } catch (err) {
        console.warn(`Could not parse \`${field}\` frontmatter:`, err, raw);
        return [];
    }
}

function parsePost(raw, defaultTitle = "Untitled") {
    const { meta, body } = parseFrontmatter(raw);
    const title = meta.title || defaultTitle;
    return {
        date: meta.date || "",
        title,
        nav: meta.nav || title,
        location: meta.location || "",
        img: resolveImage(meta.img),
        participants: parseList(meta.participants, "participants"),
        gallery: parseList(meta.gallery, "gallery").map((item) => ({
            src: resolveImage(item.src),
            alt: item.alt || "",
        })),
        columns: [parseMarkdown(body)],
    };
}

export function loadPosts() {
    const mission = parsePost(missionMd, "Mission");
    const posts = Object.values(blogModules)
        .map((raw) => parsePost(raw))
        .sort((a, b) => a.date.localeCompare(b.date));
    return [mission, ...posts];
}

export function loadAbout() {
    const { meta, body } = parseFrontmatter(about1Md);
    const { body: side } = parseFrontmatter(about2Md);
    return {
        title: meta.title || "About",
        columns: [parseMarkdown(body), parseSectionCells(side)],
    };
}

// "## Heading" blocks → [{ heading, html }], in order; `---` separators dropped.
function parseSectionCells(md = "") {
    return md
        .replace(/\r\n?/g, "\n")
        .split(/^## /m)
        .slice(1)
        .map((chunk) => {
            const nl = chunk.indexOf("\n");
            const heading = (nl < 0 ? chunk : chunk.slice(0, nl)).trim();
            const text = nl < 0 ? "" : chunk.slice(nl + 1).replace(/^\s*-{3,}\s*$/gm, "").trim();
            return { heading, html: parseMarkdown(text) };
        });
}

const NEWS_ITEM = /^\*\*(.+?)\*\*\s*([\s\S]*)$/;

export function loadNews() {
    const { body } = parseFrontmatter(newsMd);
    return paragraphs(body).map((block) => {
        const m = block.match(NEWS_ITEM);
        return m ? { date: m[1], text: m[2] } : { date: "", text: block };
    });
}

const PROGRAMME_ITEM = /^\*\*(.+?)\*\*\s*[—–-]+\s*(.+)$/;

function parseProgramme(text = "") {
    const items = [];
    text.split("\n").forEach((raw) => {
        const line = raw.trim();
        const m = line.match(PROGRAMME_ITEM);
        if (m) {
            items.push({ time: m[1], title: m[2], details: [] });
        } else if (line && items.length) {
            items[items.length - 1].details.push(line);
        }
    });
    return items;
}

export function loadWorkshop() {
    const { meta, body } = parseFrontmatter(workshopMd);
    const sections = splitSections(body);
    return {
        meta,
        date: parseDate(meta.date),
        times: meta.time ? meta.time.split(/[–-]/).map((t) => t.trim()) : [],
        question: paragraphs(sections.question).join(" "),
        description: paragraphs(sections.description),
        programme: parseProgramme(sections.programme),
    };
}
