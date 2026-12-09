import "./Colophon.css";

const AUTHOR_URL = "https://www.neriiacopo.com";

export default function Colophon() {
    return (
        <div
            className="colophon cell h1u b clickable"
            onClick={() => (window.location.href = AUTHOR_URL)}
        >
            <p>website designed and developed by Iacopo Neri - 2026 </p>
            <div className="colophon__logo cell h1u">
                <img
                    src="https://neriiacopo.com/logo.png"
                    alt="INERI logo"
                    aria-hidden="true"
                />
            </div>
        </div>
    );
}
