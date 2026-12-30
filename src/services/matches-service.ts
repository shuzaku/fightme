
import Api from '@/services/Api'
import Params from '@/types/params'

export default {
  addMatch(params: Params) {
    return Api().post('matches', params)
  },

  addMatches(params: Params) {
    return Api().post('matches?bulk=true', params)
  },

  fetchMatches() {
    return Api().get('matches')
  },

  // The week's most viewed matches, picked daily by the channel importer
  fetchTrendingMatches(limit: number) {
    return Api().get(`trending-matches?limit=${limit}`)
  },

  patchMatch(params: Params) {
    return Api().put('matches/' + params.id, params)
  },

  getMatch(params: Params) {
    return Api().get('match/' + params) 
  },

  getMatches(params: Params) {
    return Api().get('matches/' + params) 
  },

  deleteMatch(id: string) {
    return Api().delete('match/' + id)
  },

  queryMatches (params: Params) {
    var queryNames = params.searchQuery.map(param => { return param.queryName}); 
    var queryValue = params.searchQuery.map(param => { return param.queryValue}); 
    return Api().get('matchQuery?queryName=' + queryNames.join(',') + '&queryValue=' + queryValue.join(','))
  },

  patchMatches(params: Params) {
    return Api().put('matches/', params)
  },

  queryMatchesByCharacter(params: Params & { pointChar?: string }){
    var skip = params.skip;
    var queryParams = [`skip=${skip}`];
    if(params.searchQuery){
      var queryNames = params.searchQuery.map(param => { return param.queryName});
      var queryValue = params.searchQuery.map(param => { return param.queryValue});
      queryParams.push(`queryName=${queryNames.join(',')}`);
      queryParams.push(`queryValue=${queryValue.join(',')}`)
    }
    // Narrow to matches where this character was played on point (listed first).
    if (params.pointChar) queryParams.push(`pointChar=${params.pointChar}`);

    return Api().get(`/matchesCharacter?${queryParams.join('&')}`)
  },

  queryMatchesByPlayer(params: Params){
    var skip = params.skip;
    var queryParams = [`skip=${skip}`];
    if(params.searchQuery){
      var queryNames = params.searchQuery.map(param => { return param.queryName}); 
      var queryValue = params.searchQuery.map(param => { return param.queryValue}); 
      queryParams.push(`queryName=${queryNames.join(',')}`);
      queryParams.push(`queryValue=${queryValue.join(',')}`)
    }

    return Api().get(`/matchesPlayer?${queryParams.join('&')}`)
  },

  queryMatchesFeed(params: { skip: number; gameId?: string; characterId?: string; playerId?: string }) {
    const queryParams = [`skip=${params.skip}`];
    if (params.gameId)       queryParams.push(`gameId=${params.gameId}`);
    if (params.characterId)  queryParams.push(`characterId=${params.characterId}`);
    if (params.playerId)     queryParams.push(`playerId=${params.playerId}`);
    return Api().get(`matchesFeed?${queryParams.join('&')}`);
  },

  queryMatchesByTeam(params: { skip: number; gameId: string; char1?: string; char2?: string; pointChar?: string }) {
    const queryParams = [`skip=${params.skip}`, `gameId=${params.gameId}`];
    if (params.char1) queryParams.push(`char1=${params.char1}`);
    if (params.char2) queryParams.push(`char2=${params.char2}`);
    // Point character = first entry in a player's CharacterIds array.
    if (params.pointChar) queryParams.push(`pointChar=${params.pointChar}`);
    return Api().get(`/matchesTeam?${queryParams.join('&')}`);
  },

  queryMatchesByGame(params: Params){
    var skip = params.skip;
    var queryParams = [`skip=${skip}`];
    if(params.searchQuery){
      var queryNames = params.searchQuery.map(param => { return param.queryName}); 
      var queryValue = params.searchQuery.map(param => { return param.queryValue}); 
      queryParams.push(`queryName=${queryNames.join(',')}`);
      queryParams.push(`queryValue=${queryValue.join(',')}`)
    }

    return Api().get(`/matchesGame?${queryParams.join('&')}`)
  },
} 