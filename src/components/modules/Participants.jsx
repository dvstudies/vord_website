import Dropdown from "../ui/Dropdown.jsx";

export default function Participants({ people }) {
    if (!people?.length) return null;

    return (
        <Dropdown label="Participants" className="participants" theme="b" fit>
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
        </Dropdown>
    );
}
