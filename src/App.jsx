import { useEffect, useMemo, useRef, useState } from "react";
import Landing from "./components/Landing.jsx";
import Nav from "./components/Nav.jsx";
import Blog from "./components/Blog.jsx";
import About from "./components/About.jsx";
import Workshop from "./components/Workshop.jsx";
import Stack from "./components/Stack.jsx";
import Colophon from "./components/Colophon.jsx";
import { BrandAttribution } from "./components/Brand.jsx";
import { getDailyArtwork } from "./data/fallbackArtworks.js";
import { loadPosts } from "./utils/fetchFiles.jsx";
import { parseFrontmatter, parseMarkdown } from "./utils/parseMarkdown.js";
import missionMd from "./content/mission.md?raw";
import "./styles/global.css";
import "./styles/animations.css";

const MAX_LOAD_WAIT_MS = 48000;

// Direct URLs for individual slides, e.g. /vord_website/thinking_with_images.
// The build writes a copy of index.html for each route (see vite.config.js).
const DEEP_LINKS = { thinking_with_images: "workshop" };
const BASE = import.meta.env.BASE_URL;

// Mission gallery: frontmatter paths are relative to /public and get the
// Vite base prefixed here, so they resolve from the site root on every
// route (e.g. /vord_website/thinking_with_images/ still loads
// /vord_website/vord1/…, not …/thinking_with_images/vord1/…).
function parseGallery(raw) {
    if (!raw) return [];
    try {
        return JSON.parse(raw).map((item) => ({
            src: `${BASE}${String(item.src).replace(/^\/+/, "")}`,
            alt: item.alt || "",
        }));
    } catch {
        return [];
    }
}

function getDeepLinkSection() {
    const path = window.location.pathname
        .slice(BASE.length - 1)
        .replace(/^\/+|\/+$/g, "");
    return DEEP_LINKS[path] ?? null;
}

function pathForSection(navId) {
    const route = Object.keys(DEEP_LINKS).find((k) => DEEP_LINKS[k] === navId);
    return route ? `${BASE}${route}` : BASE;
}

export default function App() {
    const [artwork, setArtworkData] = useState(null);
    const [activeSection, setActiveSection] = useState("landing");
    // Arriving on a deep link skips the landing loader and opens that slide.
    const [deepLinkSection] = useState(getDeepLinkSection);
    const [loaded, setLoaded] = useState(Boolean(deepLinkSection));

    const posts = useMemo(loadPosts, []);
    const stackRef = useRef(null);

    // Blog section: Mission first, then every post (Methodology, Workshops…)
    const blogEntries = useMemo(() => {
        const { meta, body } = parseFrontmatter(missionMd);
        const mission = {
            date: "",
            title: meta.title || "Mission",
            location: meta.location || "",
            img: null,
            participants: [],
            gallery: parseGallery(meta.gallery),
            html: parseMarkdown(body),
            nav: meta.nav || meta.title || "Mission",
        };
        return [mission, ...posts].map((post, i) => ({
            id: i === 0 ? "blog" : `blog-${i}`,
            label: post.nav || post.title,
            post,
        }));
    }, [posts]);

    // Slide 0 is always the Landing. It's in the stack from the very
    // first render (it runs the loading animation and reports `loaded`);
    // the content slides are only appended once loading is done, so the
    // page can't be scrolled past the loader. The Landing keeps the same
    // key throughout, so the canvas is never remounted.
    const slides = useMemo(() => {
        const landingSlide = {
            id: "landing",
            navId: "landing",
            axis: "vertical",
            theme: "landing",
            render: ({ visible }) => (
                <Landing
                    artwork={artwork}
                    visible={visible}
                    setLoaded={setLoaded}
                />
            ),
        };

        if (!loaded) return [landingSlide];

        const blogSlides = blogEntries.map(({ id, post }, i) => ({
            id,
            navId: id,
            axis: i === 0 ? "vertical" : "horizontal",
            theme: "b",
            render: () => <Blog post={post} />,
        }));

        return [
            landingSlide,
            {
                id: "workshop",
                navId: "workshop",
                axis: "vertical",
                theme: "w",
                render: () => <Workshop />,
            },
            ...blogSlides,
            {
                id: "about",
                navId: "about",
                axis: "vertical",
                theme: "b",
                render: () => <About />,
            },
        ];
    }, [blogEntries, artwork, loaded]);

    useEffect(() => {
        async function fetchArtwork() {
            try {
                const data = await getDailyArtwork();
                setArtworkData(data);
            } catch (error) {
                console.error("Error fetching daily artwork:", error);
                setLoaded(true);
            }
        }
        fetchArtwork();

        const fallback = setTimeout(() => setLoaded(true), MAX_LOAD_WAIT_MS);
        return () => clearTimeout(fallback);
    }, []);

    // Jump straight to the deep-linked slide once the content slides exist.
    const deepLinkDone = useRef(false);
    const deepLinkArrived = useRef(false);
    useEffect(() => {
        if (!loaded || !deepLinkSection || deepLinkDone.current) return;
        deepLinkDone.current = true;
        if ("scrollRestoration" in history) history.scrollRestoration = "manual";
        stackRef.current?.scrollToId(deepLinkSection, { instant: true });
    }, [loaded, deepLinkSection]);

    // Keep the address bar in step with the slide, so the URL can be shared.
    useEffect(() => {
        if (!loaded) return;
        // On a deep link, wait until the jump has landed before syncing.
        if (activeSection === deepLinkSection) deepLinkArrived.current = true;
        if (deepLinkSection && !deepLinkArrived.current) return;
        const target = pathForSection(activeSection);
        const current = window.location.pathname.replace(/\/+$/, "") || "/";
        if (current !== (target.replace(/\/+$/, "") || "/")) {
            history.replaceState(null, "", target + window.location.hash);
        }
    }, [activeSection, loaded, deepLinkSection]);

    function scrollToSection(id) {
        stackRef.current?.scrollToId(id);
    }

    return (
        <div className="app">
            {loaded && (
                <Nav
                    activeSection={activeSection}
                    onNavigate={scrollToSection}
                    blogEntries={blogEntries}
                />
            )}

            <BrandAttribution />

            <div className="sections">
                <Stack
                    ref={stackRef}
                    slides={slides}
                    onActiveChange={(navId) =>
                        setActiveSection(navId ?? "landing")
                    }
                />
                {/* {loaded && <Colophon />} */}
            </div>
        </div>
    );
}
