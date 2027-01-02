import type { Page, Route } from '@playwright/test';
import * as data from './data';
import { API_URL } from './site';

const byId = <T extends { _id: string }>(list: T[], id: string) =>
    list.filter((item) => item._id === id);

/** Answers the site's API calls from made-up data and remembers what was saved. */
export class FakeApi {
    account = data.newAccount();
    saves: { method: string; path: string; body: any }[] = [];
    /** Requests nothing here answers. A test that causes one fails. */
    unknown: string[] = [];
    /** How long each save takes, for checks on quick clicking. */
    saveDelay = 0;

    async install(page: Page) {
        await page.route(`${API_URL}/**`, (route) => this.answer(route));
    }

    savesTo(path: string) {
        return this.saves.filter((save) => save.path === path).map((save) => save.body);
    }

    private async answer(route: Route) {
        const request = route.request();
        const url = new URL(request.url());
        const path = url.href.slice(API_URL.length).split('?')[0].replace(/^\/+/, '');

        if (request.method() !== 'GET') {
            if (this.saveDelay) await new Promise((done) => setTimeout(done, this.saveDelay));
            const body = request.postDataJSON();
            this.saves.push({ method: request.method(), path, body });
            return route.fulfill({ json: this.save(path, body) });
        }

        const json = this.read(path, url.searchParams);
        if (json === undefined) {
            this.unknown.push(`GET ${path}${url.search}`);
            return route.fulfill({ status: 404, json: {} });
        }
        return route.fulfill({ json });
    }

    private save(path: string, body: any) {
        if (path === `accounts/${this.account._id}`) {
            // The server keeps any list that is left out.
            for (const [key, value] of Object.entries(body)) {
                if (key in this.account && value !== undefined) (this.account as any)[key] = value;
            }
        }
        return { success: true };
    }

    private accountWithDetails() {
        const { FollowedPlayers, FollowedGames, FollowedCharacters } = this.account;
        return {
            ...this.account,
            FollowedPlayersDetails: FollowedPlayers.flatMap((follow) =>
                byId([data.ann, data.ben], follow.PlayerId)
            ),
            FollowedGamesDetails: FollowedGames.flatMap((follow) => byId([data.game], follow.GameId)),
            FollowedCharactersDetails: FollowedCharacters.flatMap((follow) =>
                byId([data.aya, data.boro], follow.CharacterId)
            ),
        };
    }

    private read(path: string, query: URLSearchParams): unknown {
        const { game, ann, ben, aya, boro, matches, combo, montage, tournament } = data;
        // Lists load more as you scroll; everything fits on the first page.
        const firstPage = <T>(list: T[]) => (Number(query.get('skip') || 0) > 0 ? [] : list);
        const [resource, id, extra] = path.split('/').map(decodeURIComponent);

        switch (resource) {
            case 'accounts':
                return { account: [this.accountWithDetails()] };
            case 'games':
                if (extra === 'stats') return { characters: 2, matches: 3, tournaments: 1, combos: 1 };
                return id ? game : { games: [game] };
            case 'gameQuery':
                return { games: [game] };
            case 'characters':
                return { characters: id ? byId([aya, boro], id) : [aya, boro] };
            case 'characterQuery':
                return { characters: [aya, boro] };
            case 'characterSlug':
                return { characters: [aya, boro].filter((character) => character.Slug === id) };
            case 'players':
                return { players: id ? byId([ann, ben], id) : [ann, ben] };
            case 'playerSlug':
                return {
                    players: [ann, ben]
                        .filter((player) => player.Slug === id)
                        .map((player) => ({ ...player, GamesPlayed: [{ game, characters: [aya] }] })),
                };
            case 'match':
                return { matches: byId(matches, id) };
            case 'matchesFeed':
            case 'matchesGame':
            case 'matchesCharacter':
            case 'matchesPlayer':
            case 'characterMatchup':
            case 'characterSlugMatchup':
                return { matches: firstPage(matches) };
            case 'comboClipsQuery':
                return { comboClips: firstPage([combo]) };
            case 'comboClip':
                return { comboClip: byId([combo], id) };
            case 'montages':
                return { montages: firstPage([montage]) };
            case 'montage':
                return { montages: byId([montage], id) };
            case 'tournamentSearch':
                return { tournaments: [tournament], total: 1, page: 1, pageSize: 24, totalPages: 1 };
            case 'tournaments':
                if (extra !== 'results') return { tournaments: [tournament] };
                return { tournament, topStandings: [], rounds: [], videoCount: 0, setVideos: {} };
            case 'tournament-matches':
                return { matches: firstPage([data.tournamentMatch]) };
            case 'tier-lists':
                if (!id) return [data.tierList];
                // One list comes with ids instead of whole characters.
                return {
                    ...data.tierList,
                    GameId: game._id,
                    Tiers: data.tierList.Tiers.map((tier) => ({
                        ...tier,
                        Characters: tier.Characters.map((character) => character._id),
                    })),
                };
            case 'counts':
                return { success: true, data: { players: 2, games: 1, matches: 3, tournaments: 1 } };
            case 'trending-matches':
                return {
                    matches: matches.map(({ _id, VideoUrl }) => ({
                        _id,
                        VideoUrl,
                        Views: 10,
                        Team1: [ann.Name],
                        Team2: [ben.Name],
                        Game: game.Title,
                    })),
                };
            case 'player-ratings':
                return { ratings: [], total: 0, minRatedSets: 20 };
            case 'season-power-rankings':
                return id === 'seasons' ? { seasons: [] } : { rankings: [], total: 0 };
            case 'featured-video':
                return { video: [] };
            case 'recentUpdates':
            case 'updates':
                return { updates: [] };
            case 'matchAnalysis':
                return { analyses: [] };
            case 'match-note-query':
                return { matchNotes: [] };
            case 'character-moves':
                return [{ _id: 'move-1', CharacterId: id, MoveName: 'Standing Light' }];
            case 'collectionQuery':
                return { collections: [] };
            case 'noteQuery':
                return { notes: [] };
            case 'player-link-requests':
                return { requests: [] };
            case 'search':
                return { searchValues: [{ ...aya, Game: [game] }] };
            default:
                return undefined;
        }
    }
}
