const SAAVN_ROUTES = {
    BASE: 'https://www.jiosaavn.com/api.php',
    SEARCH: {
        ALL: 'autocomplete.get',
        SONGS: 'search.getResults',
        ALBUMS: 'search.getAlbumResults',
        ARTISTS: 'search.getArtistResults',
        PLAYLISTS: 'search.getPlaylistResults',
        ARTIST_OTHER_TOP_SONGS: 'search.artistOtherTopSongs',
        ACTOR_OTHER_TOP_SONGS: 'search.actorOtherTopSongs',
    },
    SONG: {
        ID: 'song.getDetails',
        LINK: 'webapi.get',
        SUGGESTIONS: 'webradio.getSong',
        RECO: 'reco.getreco',
        LYRICS: 'lyrics.getLyrics',
        STATION: 'webradio.createEntityStation',
    },
    ALBUM: {
        DETAILS: 'content.getAlbumDetails',
        LINK: 'webapi.get',
    },
    ARTIST: {
        DETAILS: 'artist.getArtistPageDetails',
        LINK: 'webapi.get',
        SONGS: 'artist.getArtistMoreSong',
        ALBUMS: 'artist.getArtistMoreAlbum',
    },
    PLAYLIST: {
        DETAILS: 'playlist.getDetails',
        LINK: 'webapi.get',
    },
    BROWSE: {
        MODULES: 'content.getBrowseModules',
        TRENDING: 'content.getTrending',
    },
} as const;

export default SAAVN_ROUTES;
