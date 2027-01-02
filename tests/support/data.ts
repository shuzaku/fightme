// Made-up records in the shape the API returns them.
const id = (n: number) => String(n).padStart(24, '0');
const IMAGE = 'https://images.test/picture.png';

export const game = {
    _id: id(1),
    Title: 'Test Fighter',
    Abbreviation: 'TF',
    LogoUrl: IMAGE,
    CoverArt: IMAGE,
    ReleaseDate: '2024-01-01T00:00:00.000Z',
    IsFeatured: true,
};

export const ann = { _id: id(21), Name: 'Ann Example', Slug: 'ann-1', MatchupAppearance: 5 };
export const ben = { _id: id(22), Name: 'Ben Example', Slug: 'ben-2', MatchupAppearance: 3 };

const character = (n: number, name: string, slug: string) => ({
    _id: id(n),
    Name: name,
    Slug: slug,
    GameId: game._id,
    ImageUrl: IMAGE,
    AvatarUrl: IMAGE,
    Archetype: 'All-Rounder',
    Gameplan: 'Stay close.',
    Strengths: 'Fast.',
    Weakness: 'Short range.',
    OverviewUrl: 'overview001',
    Tier: 'S',
    PickRate: 5,
    WinRate: 50,
    Ease: 2,
    Players: [ann],
    releaseDate: '2024-01-01T00:00:00.000Z',
});

export const aya = character(11, 'Aya', 'tf_aya');
export const boro = character(12, 'Boro', 'tf_boro');

const match = (n: number) => ({
    _id: id(n),
    VideoUrl: `matchvid${n}`.padEnd(11, '0'),
    GameId: game._id,
    Team1Players: [{ Slot: 1, Id: ann._id, CharacterIds: [aya._id] }],
    Team2Players: [{ Slot: 2, Id: ben._id, CharacterIds: [boro._id] }],
    StartTime: '1:00',
    EndTime: '2:30',
    PublishedAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    Team1Player: [ann],
    Team2Player: [ben],
    Team1PlayerCharacters: [aya],
    Team2PlayerCharacters: [boro],
    Game: [game],
});

export const matches = [31, 32, 33].map(match);

export const combo = {
    _id: id(41),
    Inputs: ['5L > 5M > 5H'],
    Tags: [],
    CharacterId: aya._id,
    Hits: 3,
    Damage: 250,
    Url: 'combovid001',
    VideoType: 'youtube',
    StartTime: '5',
    EndTime: '15',
    createdAt: '2026-01-01T00:00:00.000Z',
    Character: aya,
    Game: game,
};

export const montage = {
    _id: id(51),
    Players: [ann._id],
    Characters: [aya],
    VideoUrl: 'montagev001',
    GameId: game._id,
    createdAt: '2026-01-01T00:00:00.000Z',
    Player: [ann],
    Game: [game],
};

export const tournament = {
    _id: id(61),
    Name: 'Test Cup 2026',
    Location: 'Testville',
    EventDate: '2026-01-10T00:00:00.000Z',
    EndDate: '2026-01-11T00:00:00.000Z',
    Games: [game],
    GameId: game,
    Image: IMAGE,
    BracketUrl: 'https://brackets.test/cup',
    EntrantCount: 16,
    Tier: 1,
    IsFinished: true,
};

export const tournamentMatch = {
    _id: id(71),
    TournamentId: tournament._id,
    Tournament: [tournament],
    GameId: game._id,
    VideoUrl: 'tourneyv001',
    VideoPlatform: 'Youtube',
    ClipStart: '1:00',
    ClipEnd: '2:00',
    Team1Players: [{ Slot: 1, Id: ann._id, CharacterIds: [aya._id] }],
    Team2Players: [{ Slot: 2, Id: ben._id, CharacterIds: [boro._id] }],
    Team1Player: [ann],
    Team2Player: [ben],
    Team1PlayerCharacters: [aya],
    Team2PlayerCharacters: [boro],
    Game: [game],
};

export const tierList = {
    _id: id(81),
    Name: 'Test tier list',
    Views: 3,
    Likes: [],
    GameId: game,
    OwnerId: { _id: id(91), DisplayName: 'Tester' },
    Tiers: [{ _id: id(82), Name: 'S', Color: '#ff7f7f', Characters: [aya] }],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
};

export const newAccount = () => ({
    _id: id(91),
    DisplayName: 'Tester',
    Email: 'tester@example.test',
    AccountType: 'user',
    IsEmailVerified: true,
    FavoriteVideos: [] as { ContentType: string; Id: string }[],
    FollowedPlayers: [] as { PlayerId: string; AddedDate: string }[],
    FollowedGames: [] as { GameId: string; AddedDate: string }[],
    FollowedCharacters: [] as { CharacterId: string; AddedDate: string }[],
    Collections: [] as { _id: string; Name: string }[],
});
