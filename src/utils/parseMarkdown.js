export function fmtShort(dateStr) {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y.slice(2)}`;
}

export function fmtLong(dateStr) {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}.${m}.${y}`;
}

function bracketDelta(str) {
    let depth = 0;
    for (const ch of str) {
        if (ch === "[" || ch === "{") depth++;
        else if (ch === "]" || ch === "}") depth--;
    }
    return depth;
}

export function parseFrontmatter(raw) {
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    if (!match) return { meta: {}, body: raw };

    const meta = {};
    const lines = match[1].split(/\r?\n/);
    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        const keyMatch = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
        if (!keyMatch) {
            i++;
            continue;
        }

        const key = keyMatch[1];
        let value = keyMatch[2];
        let depth = bracketDelta(value);
        let started = /[[{]/.test(value);
        let j = i + 1;

        // A value that opens a [ ] or { } block — whether it opens on this
        // line or the next — keeps consuming lines until the block closes.
        // This lets fields like `participants` span multiple lines in the
        // frontmatter instead of being forced onto one line.
        while (
            j < lines.length &&
            (depth > 0 || (!started && /^\s*[[{]/.test(lines[j])))
        ) {
            value += "\n" + lines[j];
            depth += bracketDelta(lines[j]);
            if (/[[{]/.test(lines[j])) started = true;
            j++;
        }

        meta[key] = value.trim();
        i = j;
    }

    return { meta, body: match[2] };
}

// Frontmatter arrays/objects are hand-edited JSON-ish values; tolerate
// trailing commas (invalid per strict JSON, but easy to leave behind when
// reformatting a multi-line block by hand or via an editor/formatter).
export function parseJSONLoose(str) {
    return JSON.parse(str.replace(/,(\s*[\]}])/g, "$1"));
}

export function parseMarkdown(md) {
    return md
        .replace(/\r\n?/g, "\n")
        .split(/\n\s*\n+/)
        .map((block) => {
            block = block.trim();
            if (!block) return "";
            if (block.startsWith("### "))
                return `<h3>${inline(block.slice(4))}</h3>`;
            if (block.startsWith("## "))
                return `<h2>${inline(block.slice(3))}</h2>`;
            if (block.startsWith("# "))
                return `<h1>${inline(block.slice(2))}</h1>`;
            if (/^-{3,}$/.test(block)) return "<hr />";
            return `<p>${inline(block.replace(/\r?\n/g, " "))}</p>`;
        })
        .join("\n");
}

export function inline(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        // [text](https://…) → external link (http/https/mailto only)
        .replace(
            /\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g,
            '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
        )
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>");
}
