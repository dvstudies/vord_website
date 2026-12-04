import { useEffect, useRef, useState } from "react";
import "./Nav.css";

export default function Nav({ activeSection, onNavigate, blogEntries = [] }) {
    const [open, setOpen] = useState(false);
    const navRef = useRef(null);

    // Close on outside click and on Escape
    useEffect(() => {
        if (!open) return;
        const onPointer = (e) => {
            if (navRef.current && !navRef.current.contains(e.target))
                setOpen(false);
        };
        const onKey = (e) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const goTo = (id) => {
        setOpen(false);
        onNavigate(id);
    };

    const goHome = () => {
        setOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const blogActive = blogEntries.some(({ id }) => id === activeSection);

    return (
        <nav
            ref={navRef}
            className={`main-nav${open ? " main-nav--open" : ""}`}
            aria-label="Main navigation"
        >
            <div className="nav-bar">
                <NavIconButton
                    className="nav-home"
                    label="Back to home"
                    onClick={goHome}
                >
                    <HomeIcon />
                </NavIconButton>

                <NavIconButton
                    className="nav-event"
                    label="Thinking with Images workshop"
                    onClick={() => goTo("workshop")}
                >
                    <EventIcon />
                </NavIconButton>

                <NavIconButton
                    className={blogActive ? "nav-toggle--active" : ""}
                    label={open ? "Close blog menu" : "Open blog menu"}
                    onClick={() => setOpen((o) => !o)}
                    aria-expanded={open}
                    aria-controls="nav-menu"
                >
                    <MenuIcon />
                </NavIconButton>

                <NavIconButton
                    className={`nav-about${activeSection === "about" ? " nav-toggle--active" : ""}`}
                    label="About"
                    onClick={() => goTo("about")}
                >
                    <AboutIcon />
                </NavIconButton>
            </div>

            <ul
                id="nav-menu"
                className="nav-menu"
                hidden={!open}
            >
                {blogEntries.map(({ id, label }) => (
                    <li key={id}>
                        <NavItem
                            label={label}
                            active={activeSection === id}
                            onClick={() => goTo(id)}
                        />
                    </li>
                ))}
            </ul>
        </nav>
    );
}

/* ---- Building blocks ---- */

// One square grid cell in the top bar
function NavIconButton({ className = "", label, onClick, children, ...rest }) {
    return (
        <button
            className={`nav-toggle ${className}`.trim()}
            aria-label={label}
            onClick={onClick}
            {...rest}
        >
            {children}
        </button>
    );
}

// One row of the dropdown menu
function NavItem({ label, active, onClick, className = "" }) {
    return (
        <button
            className={`nav-btn ${className}${active ? " nav-btn--active" : ""}`.trim()}
            onClick={onClick}
            aria-current={active ? "page" : undefined}
        >
            {label}
        </button>
    );
}

/* ---- Icons ---- */

// "i" in a circle
function AboutIcon() {
    return (
        <svg
            className="nav-about__icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v6" />
            <circle className="nav-about__dot" cx="12" cy="7.5" r="1.1" />
        </svg>
    );
}

function HomeIcon() {
    return (
        <svg
            className="nav-home__icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <path d="M3 11 12 3.5 21 11" />
            <path d="M5.5 9v11h13V9" />
        </svg>
    );
}

// Speech balloon in front of an empty frame
function EventIcon() {
    return (
        <svg
            className="nav-event__icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <rect x="9.5" y="2.5" width="12" height="10" />
            <path
                className="nav-event__balloon"
                d="M9.5 8.5c3.6 0 6.5 2.5 6.5 5.5s-2.9 5.5-6.5 5.5c-.8 0-1.6-.1-2.3-.3L3.5 21.5l1-3C3.6 17.4 3 15.8 3 14c0-3 2.9-5.5 6.5-5.5Z"
            />
            {[7, 9.5, 12].map((cx) => (
                <circle key={cx} className="nav-event__dot" cx={cx} cy="14" r="1" />
            ))}
        </svg>
    );
}

// Three bars; morph into an X via .main-nav--open in Nav.css
function MenuIcon() {
    return (
        <>
            <span className="nav-toggle__bar" />
            <span className="nav-toggle__bar" />
            <span className="nav-toggle__bar" />
        </>
    );
}
