// deno-fmt-ignore-file
// biome-ignore-all format: generated types do not need formatting
// prettier-ignore
import type { PathsForPages, GetConfigResponse, SearchCodecsForPages } from 'waku/router';

// prettier-ignore
import type { getConfig as File_Index_getConfig } from './pages/index';
// prettier-ignore
import type { getConfig as File_Lobby_getConfig } from './pages/lobby';
// prettier-ignore
import type { getConfig as File_LobbyRoomId_getConfig } from './pages/lobby/room/[id]';
// prettier-ignore
import type { getConfig as File_Login_getConfig } from './pages/login';
// prettier-ignore
import type { getConfig as File_Profile_getConfig } from './pages/profile';
// prettier-ignore
import type { getConfig as File_RaceRaceId_getConfig } from './pages/race/[raceId]';
// prettier-ignore
import type { getConfig as File_Verify_getConfig } from './pages/verify';

// prettier-ignore
type Page =
| ({ path: '/' } & GetConfigResponse<typeof File_Index_getConfig>)
| ({ path: '/lobby' } & GetConfigResponse<typeof File_Lobby_getConfig>)
| ({ path: '/lobby/room/[id]' } & GetConfigResponse<typeof File_LobbyRoomId_getConfig>)
| ({ path: '/login' } & GetConfigResponse<typeof File_Login_getConfig>)
| ({ path: '/profile' } & GetConfigResponse<typeof File_Profile_getConfig>)
| ({ path: '/race/[raceId]' } & GetConfigResponse<typeof File_RaceRaceId_getConfig>)
| ({ path: '/verify' } & GetConfigResponse<typeof File_Verify_getConfig>);

// prettier-ignore
declare module 'waku/router' {
  interface RouteConfig {
    paths: PathsForPages<Page>;
  }
  interface CreatePagesConfig {
    pages: Page;
  }
  interface SearchCodecsConfig extends SearchCodecsForPages<Page> {}
}
