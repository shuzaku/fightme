
import Player from './views/player.vue';
import Players from './views/players.vue';
import Character from './views/character.vue';
import Combos from './views/combos.vue';
import Combo from './views/combo.vue';
import Match from './views/match.vue';
import Matches from './views/matches.vue';
import Games from './views/games.vue';
import Game from './views/game.vue';
import Home from './views/home.vue';

import FavoriteMatches from './views/favorites.vue';
import FavoriteCombos from './views/favorite-combos.vue';
import Montages from './views/montages.vue';
import MatchUps from './views/matchups.vue';
import Test from './views/test.vue';
import Favorites from './views/favorites.vue';
import Collections from './views/collections.vue';
import Collection from './views/collection.vue';
import Note from './views/notes.vue';
import YoutubeGenerator from './views/youtube-generator.vue';
import Tournament from './views/tournament.vue';
import TournamentsBrowse from './views/tournaments-browse.vue';
import TournamentDetail from './views/tournament-detail.vue';
import TournamentMatch from './views/tournament-match.vue';
import TournamentMatchesImport from './views/tournament-matches-import.vue';
import CreateTournament from './views/create-tournament.vue';
import EditTournament from './views/edit-tournament.vue';
import PlayerList from './views/player-list.vue';
import PlayerMerge from './views/merge-players-view.vue';
import LinkUserToPlayer from './views/link-user-to-player-view.vue';

import DeviceAuth from './views/device-auth.vue';
import MatchReview from './views/match-review.vue';
import AdminVideoApproval from './views/admin-video-approval.vue';
import AdminImportChannels from './views/admin-import-channels.vue';
import AdminImportReview from './views/admin-import-review.vue';
import AdminPlayerLinkApproval from './views/admin-player-link-approval.vue';
import TierListMaker from './views/tier-list-maker.vue';
import TierListGallery from './views/tier-list-gallery.vue';
import TierListDetails from './views/tier-list-details.vue';
import ComboGenerator from './views/combo-generator.vue';
import HowItWorks from './views/how-it-works.vue';
import UseCases from './views/use-cases.vue';
import Landing from './views/landing.vue';
import NotFound from './views/not-found.vue';
import MultiStream from './views/multi-stream.vue';
import MatchLogs from './views/match-logs.vue';
import GameplanMaker from './views/gameplan-maker.vue';
import GameplanGallery from './views/gameplan-gallery.vue';
import Calendar from './views/calendar.vue';

const routes = [
    {
        path: '/',
        name: 'Home',
        component: Home,
        meta: {
            title: 'Fighters Edge — Find any matchup, instantly',
            metaTags: [
                {
                    name: 'Fighters-Edge',
                    content: 'Fighters-edge.com is the search engine for fighting game footage. Find any matchup, any player, any tournament — free, forever.'
                }
            ]
        }
    },
    { path: '/home-classic', name: 'HomeClassic', component: Home },
    { path: '/landing', name: 'Landing', component: Landing },
    {
        path: '/collections',
        name: 'Collections',
        component: Collections,
        meta: {
            title: 'My Collections | Fighters Edge',
            signInFor: 'see your collections',
            description: 'Your saved match and combo collections. Organize footage by matchup, character, or any concept you\'re studying.',
        },
    },
    {
        path: '/combos',
        name: 'Combos',
        component: Combos,
        meta: {
            title: 'Combo Clips | Fighters Edge',
            description: 'Watch and study combo footage for every character across Street Fighter 6, Tekken 8, 2XKO, GGST, and more.',
        },
    },
    { path: '/combo/:id', name: 'Combo', component: Combo },
    { path: '/combos/game/:gameId', name: 'Game Combos', component: Combos },
    { path: '/combos/character/:characterId', name: 'Character Combos', component: Combos },
    {
        path: '/combo-generator',
        name: 'Combo Generator',
        component: ComboGenerator,
        meta: {
            title: 'Combo Generator | Fighters Edge',
            description: 'Generate and explore combo routes for your character. Find optimal damage and corner carry combos.',
        },
    },
    { path: '/combo-generator/character/:characterId', name: 'Character Combo Generator', component: ComboGenerator },
    {
        path: '/matches',
        name: 'Matches',
        component: Matches,
        meta: {
            title: 'Match Footage | Fighters Edge',
            description: 'Browse thousands of indexed pro and tournament matches across Street Fighter 6, Tekken 8, 2XKO, GGST, and more.',
        },
    },
    { path: '/matches/game/:gameId', name: 'Game Matches', component: Matches },
    { path: '/matches/character/:characterId', name: 'Character Matches', component: Matches },
    { path: '/match/:id', name: 'Match', component: Match },
    { path: '/tournament-match/:id', name: 'TournamentMatch', component: TournamentMatch },
    { path: '/tournament-matches-import', name: 'TournamentMatchesImport', component: TournamentMatchesImport },
    { path: '/create-tournament', name: 'CreateTournament', component: CreateTournament },
    {
        path: '/games',
        name: 'Games',
        component: Games,
        meta: {
            title: 'Games | Fighters Edge',
            description: 'Every major fighting game with indexed matches, characters, combos, and tournament data.',
        },
    },
    {
        path: '/game/:gameKey/character/:characterKey',
        name: 'Game Character',
        component: Character,
    },
    {
        path: '/game/:gameKey/character/:characterKey/combos',
        name: 'Game Character Combos Tab',
        component: Character,
    },
    {
        path: '/game/:gameKey/character/:characterKey/montages',
        name: 'Game Character Montages Tab',
        component: Character,
    },
    {
        path: '/game/:gameKey/character/:characterKey/online-matches',
        name: 'Game Character Online Matches Tab',
        component: Character,
    },
    {
        path: '/game/:gameKey/character/:characterKey/tournament-matches',
        name: 'Game Character Tournament Matches Tab',
        component: Character,
    },
    {
        path: '/game/:gameKey/character/:characterKey/matchups',
        name: 'Game Character Matchups Tab',
        component: Character,
    },
    {
        path: '/game/:gameKey/character/:characterKey/matchups/:character2',
        name: 'Game Character Matchups Versus Tab',
        component: Character,
    },
    { path: '/game/:gameKey', name: 'Game', component: Game },
    { path: '/home', name: 'HomeLegacy', component: Home },
    {
        path: '/montages/',
        name: 'Montages',
        component: Montages,
        meta: {
            title: 'Montages | Fighters Edge',
            description: 'Watch the best FGC montages and highlight reels from top players.',
        },
    },
    { path: '/matchups/:id/:id2', name: 'MatchUp', component: MatchUps },
    { path: '/mu/:slug1/:slug2', name: 'Slug MatchUp', component: MatchUps },
    {
        path: '/players/',
        name: 'Players',
        component: Players,
        meta: {
            title: 'Players | Fighters Edge',
            description: 'Browse pro and tournament players tracked on Fighters Edge. Follow players to get notified when new sets drop.',
        },
    },
    { path: '/player/:id', name: 'Player', component: Player },
    { path: '/p/:slug', name: 'PlayerSlug', component: Player },
    { path: '/character/:id', name: 'Character', component: Character },
    { path: '/character/:id/combos', name: 'Character Combos Tab', component: Character },
    { path: '/character/:id/montages', name: 'Character Montages Tab', component: Character },
    { path: '/character/:id/online-matches', name: 'Character Online Matches Tab', component: Character },
    { path: '/character/:id/tournament-matches', name: 'Character Tournament Matches Tab', component: Character },
    { path: '/character/:id/matchups', name: 'Character Matchups Tab', component: Character },
    { path: '/character/:id/matchups/:character2', name: 'Character Matchups Versus Tab', component: Character },
    { path: '/c/:slug', name: 'CharacterSlug', component: Character },
    { path: '/c/:slug/combos', name: 'Character Slug Combos Tab', component: Character },
    { path: '/c/:slug/montages', name: 'Character Slug Montages Tab', component: Character },
    { path: '/c/:slug/online-matches', name: 'Character Slug Online Matches Tab', component: Character },
    { path: '/c/:slug/tournament-matches', name: 'Character Slug Tournament Matches Tab', component: Character },
    { path: '/c/:slug/matchups', name: 'Character Slug Matchups Tab', component: Character },
    { path: '/c/:slug/matchups/:character2', name: 'Character Slug Matchups Versus Tab', component: Character },
    { path: '/collection/:id', name: 'Collection', component: Collection },
    {
        path: '/favorite-matches',
        name: 'Favorites Matches',
        component: FavoriteMatches,
        meta: {
            title: 'Favorite Matches | Fighters Edge',
            signInFor: 'see your favorite matches',
            description: 'Your saved favorite matches, all in one place.',
        },
    },
    {
        path: '/favorite-combos',
        name: 'Favorites Combos',
        component: FavoriteCombos,
        meta: {
            title: 'Favorite Combos | Fighters Edge',
            signInFor: 'see your favorite combos',
            description: 'Your saved favorite combo clips, all in one place.',
        },
    },
    { path: '/test', name: 'test', component: Test },
    { path: '/explore', name: 'explore', component: Home },
    {
        path: '/favorites',
        name: 'favorites',
        component: Favorites,
        meta: {
            title: 'Favorites | Fighters Edge',
            signInFor: 'see your favorites',
            description: 'Your saved matches and combos.',
        },
    },
    {
        path: '/notes',
        name: 'notes',
        component: Note,
        meta: {
            title: 'Notes | Fighters Edge',
            signInFor: 'see and write your notes',
            description: 'Your match study notes and annotations.',
        },
    },
    { path: '/youtube-generator', name: 'Youtube Generator', component: YoutubeGenerator },
    { path: '/tournament-bulk', name: 'Tournament Bulk', component: Tournament },
    { path: '/player-list', name: 'PlayerList', component: PlayerList },
    { path: '/merge-players', name: 'MergePlayers', component: PlayerMerge },
    { path: '/link-user-to-player', name: 'LinkUserToPlayer', component: LinkUserToPlayer },
    { path: '/device-auth', name: 'DeviceAuth', component: DeviceAuth },
    {
        path: '/multistream',
        name: 'MultiStream',
        component: MultiStream,
        meta: {
            title: 'Multi-Stream | Fighters Edge',
            description: 'Watch multiple Twitch streams side by side. Feature any stream as your main view.',
        },
    },
    {
        // Matches /multistream/ch1/ch2/ch3/...
        path: '/multistream/:channels(.*)',
        name: 'MultiStreamChannels',
        component: MultiStream,
        meta: {
            title: 'Multi-Stream | Fighters Edge',
            description: 'Watch multiple Twitch streams side by side. Feature any stream as your main view.',
        },
    },
    {
        path: '/match-logs',
        name: 'MatchLogs',
        component: MatchLogs,
        meta: {
            title: 'Match Log | Fighters Edge',
            description: 'Log every set you play — track game, character, opponent, score, video, and notes for every match.',
        },
    },
    { path: '/match/:id/review', name: 'MatchReview', component: MatchReview },
    { path: '/tournament/:id', name: 'Tournament', component: Tournament },
    { path: '/tournament/:id/edit', name: 'EditTournament', component: EditTournament },
    {
        path: '/tournaments',
        name: 'TournamentsBrowse',
        component: TournamentsBrowse,
        meta: {
            // No " | Fighters Edge" suffix here — setPageTitle appends it.
            // Including it makes the router's afterEach hook produce
            // "Tournaments | Fighters Edge | Fighters Edge", which this page
            // now shows because syncing filters to the URL re-runs that hook.
            title: 'Tournaments',
            description: 'Browse fighting game tournaments — filter by game, tier, date, and location.',
        },
    },
    { path: '/tournaments/:id', name: 'TournamentDetail', component: TournamentDetail },
    { path: '/admin/video-approval', name: 'AdminVideoApproval', component: AdminVideoApproval },
    { path: '/admin/import-channels', name: 'AdminImportChannels', component: AdminImportChannels },
    { path: '/admin/import-review', name: 'AdminImportReview', component: AdminImportReview },
    { path: '/admin/player-link-requests', name: 'AdminPlayerLinkApproval', component: AdminPlayerLinkApproval },
    {
        path: '/tier-list-maker',
        name: 'TierListMaker',
        component: TierListMaker,
        meta: {
            title: 'Tier List Maker | Fighters Edge',
            description: 'Build and share tier lists for any fighting game. Drag and drop characters into tiers.',
        },
    },
    {
        path: '/tier-lists',
        name: 'TierListGallery',
        component: TierListGallery,
        meta: {
            title: 'Tier Lists | Fighters Edge',
            description: 'Community-built tier lists for every major fighting game. See how the FGC ranks every character.',
        },
    },
    { path: '/tier-lists/:id', name: 'TierListDetails', component: TierListDetails },
    {
        path: '/gameplan-maker',
        name: 'GameplanMaker',
        component: GameplanMaker,
        meta: {
            title: 'Gameplan Maker | Fighters Edge',
            description: 'Build a visual gameplan for your character. Drag moves onto the canvas, connect them with arrows, and save your strategy.',
        },
    },
    {
        path: '/gameplans',
        name: 'GameplanGallery',
        component: GameplanGallery,
        meta: {
            title: 'My Gameplans | Fighters Edge',
            description: 'View and manage your saved character gameplans.',
        },
    },
    {
        path: '/calendar',
        name: 'Calendar',
        component: Calendar,
        meta: {
            title: 'FGC Calendar | Fighters Edge',
            description: 'Upcoming patches, character releases, and tournaments across every tracked fighting game.',
        },
    },
    {
        path: '/how-it-works',
        name: 'HowItWorks',
        component: HowItWorks,
        meta: {
            title: 'How It Works | Fighters Edge',
            description: 'Learn how Fighters Edge helps you find match footage, study matchups, scout opponents, and level up your game.',
        },
    },
    {
        path: '/use-cases',
        name: 'UseCases',
        component: UseCases,
        meta: {
            title: 'Use Cases | Fighters Edge',
            description: 'See how players, coaches, and content creators use Fighters Edge for tournament prep, matchup study, and content sourcing.',
        },
    },
    // Catch-all — must be last.
    {
        path: '/:pathMatch(.*)*',
        name: 'NotFound',
        component: NotFound,
        meta: {
            title: 'Page not found',
            description: 'This page does not exist on Fighters Edge.',
        },
    },
]

export default routes;