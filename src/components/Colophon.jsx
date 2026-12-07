import "./Colophon.css";

export default function Colophon() {
    return (
        <div
            id="colophon"
            className="cell h1u b clickable"
            onClick={() =>
                (window.location.href = "https://www.neriiacopo.com")
            }
        >
            <p className="t-code3">
                website designed and developed by Iacopo Neri - 2026{" "}
            </p>
            <div
                className=" cell h1u h1w b"
                style={{
                    position: "absolute",
                    right: 0,
                    width: "var(--grid-size)",
                    marginRight: "var(--grid-offset-x)",

                    // maxHeight: "inherit",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    borderRight: "none",
                    // backgroundColor: "blue",
                }}
            >
                <img
                    src="https://neriiacopo.com/logo.png"
                    alt="INERI logo"
                    aria-hidden="true"
                    width="var(--grid-size)"
                    height="100%"
                    style={{
                        maxHeight: "inherit",
                        padding: "var(--in-padding)",
                        opacity: 0.55,
                    }}
                />
            </div>
        </div>
    );
}
