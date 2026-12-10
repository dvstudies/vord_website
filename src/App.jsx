import { useEffect, useMemo, useRef, useState } from "react";
import Landing from "./components/Landing.jsx";
import Nav from "./components/Nav.jsx";
import Post from "./components/Post.jsx";
import About from "./components/About.jsx";
import Workshop from "./components/Workshop.jsx";
import Stack from "./components/Stack.jsx";
import { BrandAttribution } from "./components/Brand.jsx";
import { getDailyArtwork } from "./data/fallbackArtworks.js";
import { loadPosts } from "./utils/content.js";

const MAX_LOAD_WAIT_MS = 48000;
const DEEP_LINKS = { thinking_with_images: "workshop" };
const BASE = import.meta.env.BASE_URL;

const blogEntries = loadPosts().map((post, i) => ({
    id: i === 0 ? "blog" : `blog-${i}`,
    label: post.nav,
    post,
}));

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
    const [deepLinkSection] = useState(getDeepLinkSection);
    const [loaded, setLoaded] = useState(Boolean(deepLinkSection));
    const stackRef = useRef(null);

    const slides = useMemo(() => {
        const landingSlide = {
            id: "landing",
            axis: "vertical",
            theme: "landing",
            render: ({ visible, active }) => (
                <Landing
                    artwork={artwork}
                    visible={visible}
                    active={active}
                    loaded={loaded}
                    setLoaded={setLoaded}
                />
            ),
        };

        if (!loaded) return [landingSlide];

        const postSlides = blogEntries.map(({ id, post }, i) => ({
            id,
            axis: i === 0 ? "vertical" : "horizontal",
            theme: "b",
            render: () => <Post post={post} />,
        }));

        return [
            landingSlide,
            {
                id: "workshop",
                axis: "vertical",
                theme: "w",
                render: () => <Workshop />,
            },
            ...postSlides,
            {
                id: "about",
                axis: "vertical",
                theme: "b",
                render: () => <About />,
            },
        ];
    }, [artwork, loaded]);

    useEffect(() => {
        async function fetchArtwork() {
            try {
                setArtworkData(await getDailyArtwork());
            } catch (error) {
                console.error("Error fetching daily artwork:", error);
                setLoaded(true);
            }
        }
        fetchArtwork();

        const fallback = setTimeout(() => setLoaded(true), MAX_LOAD_WAIT_MS);
        return () => clearTimeout(fallback);
    }, []);

    const deepLinkDone = useRef(false);
    const deepLinkArrived = useRef(false);
    useEffect(() => {
        if (!loaded || !deepLinkSection || deepLinkDone.current) return;
        deepLinkDone.current = true;
        if ("scrollRestoration" in history) history.scrollRestoration = "manual";
        stackRef.current?.scrollToId(deepLinkSection, { instant: true });
    }, [loaded, deepLinkSection]);

    useEffect(() => {
        if (!loaded) return;
        if (activeSection === deepLinkSection) deepLinkArrived.current = true;
        if (deepLinkSection && !deepLinkArrived.current) return;
        const target = pathForSection(activeSection);
        const current = window.location.pathname.replace(/\/+$/, "") || "/";
        if (current !== (target.replace(/\/+$/, "") || "/")) {
            history.replaceState(null, "", target + window.location.hash);
        }
    }, [activeSection, loaded, deepLinkSection]);

    return (
        <div className="app">
            {loaded && (
                <Nav
                    activeSection={activeSection}
                    onNavigate={(id) => stackRef.current?.scrollToId(id)}
                    blogEntries={blogEntries}
                />
            )}

            <BrandAttribution />

            <div className="sections no-scrollbar">
                <Stack
                    ref={stackRef}
                    slides={slides}
                    onActiveChange={(navId) =>
                        setActiveSection(navId ?? "landing")
                    }
                />
            </div>
        </div>
    );
}
