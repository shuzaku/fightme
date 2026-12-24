
import Api from '@/services/Api'
import Params from '@/types/params'
import MergePlayers from '@/types/merge-players'

export default {
  //Players
  fetchPlayers() {
    return Api().get('players')
  },

  addPlayer(params: Params) {
    return Api().post('player', params)
  },

  updatePlayer(params: Params) {
    return Api().put('players/' + params.id, params)
  },

  getPlayer(params: Params) {
    return Api().get('players/' + params.id) 
  },
  
  deletePlayer(id: string) {
    return Api().delete('players/' + id)
  },

  queryPlayers (params: Params) {
    var queryNames = params.searchQuery.map(param => { return param.queryName}); 
    var queryValue = params.searchQuery.map(param => { return param.queryValue}); 
    return Api().get('playerQuery?queryName=' + queryNames.join(',') + '&queryValue=' + queryValue.join(','))
  },

  getPlayerBySlug (params: Params) {
    return Api().get('playerSlug/' + encodeURIComponent(params.slug)) 
  },

  mergePlayers (params: MergePlayers) {
    return Api().post(`/mergePlayers/${params.player1Id}/${params.player2Id}`) 
  },

  /**
   * Links a player to an account directly (admins only). Everyone else asks
   * through player-link-requests-service.
   */
  linkPlayerToUser(playerId, accountId) {
    return Api().put(`players/${playerId}/account`, { AccountId: accountId })
  },

  /** Removes the link. Allowed for admins and the linked account. */
  unlinkPlayerFromUser(playerId) {
    return Api().delete(`players/${playerId}/account`)
  },
} 