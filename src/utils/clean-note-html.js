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

// A user's own notes keep everything the full editor can add (colours, alignment,
// images, videos) but nothing that can run. Hooks belong to one purifier, so
// this needs its own.
const ownNotePurifier = DOMPurify(window);
const VIDEO_EMBED = /^https:\/\/(?:www\.youtube(?:-nocookie)?\.com\/embed\/|player\.vimeo\.com\/video\/)/i;

ownNotePurifier.addHook('uponSanitizeElement', (node, { tagName }) => {
    if (tagName === 'iframe' && !VIDEO_EMBED.test(node.getAttribute('src') || '')) node.remove();
});

export function cleanOwnNoteHtml(html) {
    return ownNotePurifier.sanitize(typeof html === 'string' ? html : '', {
        USE_PROFILES: { html: true },
        ADD_TAGS: ['iframe'],
        ADD_ATTR: ['target', 'allowfullscreen', 'frameborder'],
        FORBID_TAGS: ['style', 'form'],
    });
}
