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

export default function App() {
    const [artwork, setArtworkData] = useState(null);
    const [activeSection, setActiveSection] = useState("landing");
    const [loaded, setLoaded] = useState(false);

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
