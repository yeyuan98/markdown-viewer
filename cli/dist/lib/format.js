function formatTimestamp(ms) {
    return new Date(ms).toLocaleString();
}
function padRight(s, len) {
    return s.length >= len ? s.slice(0, len) : s + " ".repeat(len - s.length);
}
export function formatPostList(posts, jsonMode) {
    if (jsonMode || !process.stdout.isTTY) {
        return JSON.stringify(posts, null, 2);
    }
    if (posts.length === 0) {
        return "No posts found.";
    }
    const lines = [];
    lines.push(padRight("NAME", 40) + padRight("TITLE", 30) + "MODIFIED");
    lines.push("-".repeat(40 + 30 + 25));
    for (const p of posts) {
        const title = p.frontmatter.title || "(untitled)";
        lines.push(padRight(p.name, 40) +
            padRight(title, 30) +
            formatTimestamp(p.mtimeMs));
    }
    return lines.join("\n");
}
export function formatPost(post, jsonMode) {
    if (jsonMode || !process.stdout.isTTY) {
        return JSON.stringify(post, null, 2);
    }
    const lines = [];
    lines.push(`--- ${post.name} ---`);
    const title = post.frontmatter.title;
    const author = post.frontmatter.author;
    if (title)
        lines.push(`Title:   ${title}`);
    if (author)
        lines.push(`Author:  ${author}`);
    lines.push(`Modified: ${formatTimestamp(post.mtimeMs)}`);
    lines.push("---");
    lines.push("");
    lines.push(post.content);
    return lines.join("\n");
}
export function formatSuccess(message, jsonMode) {
    if (jsonMode || !process.stdout.isTTY) {
        return JSON.stringify({ success: true, message });
    }
    return message;
}
