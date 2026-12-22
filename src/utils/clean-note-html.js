/** @format */

import DOMPurify from 'dompurify';

// Match notes are HTML written by other users, so they are cleaned before they
// reach v-html or the editor. The server cleans them on save too (see
// utils/clean-note-html.js there); keep the two lists in step.
const purifier = DOMPurify(window);

purifier.addHook('afterSanitizeAttributes', (node) => {
    if (node.nodeName === 'A') {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer nofollow');
    }
    // The editor marks nested list items with ql-indent-*; no other class is kept.
    const indent = node.nodeName === 'LI' && /(?:^|\s)(ql-indent-\d)(?=\s|$)/.exec(node.className);
    if (indent) node.setAttribute('class', indent[1]);
    else node.removeAttribute('class');
});

export function cleanNoteHtml(html) {
    return purifier.sanitize(typeof html === 'string' ? html : '', {
        ALLOWED_TAGS: [
            'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'span', 'ul', 'ol', 'li',
            'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'code',
        ],
        ALLOWED_ATTR: ['href', 'class'],
        ALLOW_DATA_ATTR: false,
        ALLOW_ARIA_ATTR: false,
        ALLOWED_URI_REGEXP: /^(?:https?:|mailto:)/i,
    });
}
