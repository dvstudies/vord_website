import Dropdown from "../ui/Dropdown.jsx";
import GridFitBox from "../ui/GridFitBox.jsx";
import { useMediaQuery } from "../../hooks/useMediaQuery.js";

// Keep in sync with the phone block in styles/device.css.
const MOBILE_QUERY = "(max-width: 640px)";

export default function Participants({ people }) {
    const isMobile = useMediaQuery(MOBILE_QUERY);
    if (!people?.length) return null;

    const list = (
        <ul className="participants__list">
            {people.map((person, i) => (
                <li key={i}>
                    <p>
                        {person.name}
                        {" / "}
                        <span className="t-code">{person.affiliation}</span>
                    </p>
                    <hr />
                </li>
            ))}
        </ul>
    );

    // phones: x.loop button with a drop-up panel
    if (isMobile) {
        return (
            <Dropdown label="Participants" className="participants" theme="b" fit>
                {list}
            </Dropdown>
        );
    }

    // desktop: always shown, heading cell + fit box (like the About sections)
    return (
        <div className="dropdown titled participants participants--open">
            <div className="cell b titled__head">
                <h2>Participants</h2>
            </div>
            <GridFitBox className="cell scrollable dropdown__panel b titled__body">
                {list}
            </GridFitBox>
        </div>
    );
}
