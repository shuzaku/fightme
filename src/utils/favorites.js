// The server stores favourites as they are sent: { ContentType, Id }. Some were
// saved with lowercase names, so both are read. Entries without an id are blank.
export function readFavorites(list) {
    return (list || [])
        .filter(Boolean)
        .map((entry) => ({
            contentType: entry.ContentType || entry.contentType,
            id: entry.Id || entry.id,
        }))
        .filter((entry) => entry.id);
}

export function writeFavorites(favorites) {
    return favorites.map(({ contentType, id }) => ({ ContentType: contentType, Id: id }));
}
