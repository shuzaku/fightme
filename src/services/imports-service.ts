import Api from '@/services/Api'

export default {
  // Channels the daily import reads
  getChannels() {
    return Api().get('import-channels')
  },

  addChannel(channel: { Url: string; Kind: string; GameId?: string | null; Hint?: string }) {
    return Api().post('import-channels', channel)
  },

  updateChannel(id: string, changes: { Enabled?: boolean; GameId?: string | null; Hint?: string }) {
    return Api().put(`import-channels/${id}`, changes)
  },

  // Adds a channel the YouTube search suggested
  acceptChannel(id: string) {
    return Api().post(`import-channels/${id}/accept`, {})
  },

  deleteChannel(id: string) {
    return Api().delete(`import-channels/${id}`)
  },

  // Clips the import was not sure about
  getReview(skip = 0) {
    return Api().get(`import-review?skip=${skip}`)
  },

  approveClips(videoId: string, body: { TournamentId?: string; TournamentName?: string; Entries: any[] }) {
    return Api().post(`import-review/${videoId}/approve`, body)
  },

  dismissClips(videoId: string, EntryIds: string[]) {
    return Api().post(`import-review/${videoId}/dismiss`, { EntryIds })
  },
}
