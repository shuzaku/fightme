import Api from '@/services/Api'

/**
 * Resolving anonymous start.gg identities that appear unnamed in the rankings.
 *
 * A competitor shows as "~5091007" when their tournament-entrants rows carry a
 * StartggPlayerId but no PlayerId. Linking writes PlayerId onto those entrant
 * rows; the rankings themselves pick the name up on the next ranking run.
 * See Node-Fighters-Edge/service/entrant-links-service.js.
 */
export default {
  getUnlinked (gameId?: string, limit = 50) {
    const params = [`limit=${limit}`]
    if (gameId) params.push(`gameId=${gameId}`)
    return Api().get(`entrant-links/unlinked?${params.join('&')}`)
  },

  linkToPlayer (startggPlayerId: number, playerId: string) {
    return Api().post('entrant-links', { startggPlayerId, playerId })
  },
}
