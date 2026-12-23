
import Api from '@/services/Api'
import Params from '@/types/params'

export default {
  //Search
  fetchForSearch() {
    return Api().get('initialSearch')
  },

  search(params: Params) {
    return Api().get(`search?value=${encodeURIComponent(params.searchQuery[0].queryValue || '')}`)
  },

  getCounts() {
    return Api().get('counts')
  },

  getCountsSince(since: string) {
    return Api().get(`counts?since=${encodeURIComponent(since)}`)
  },
} 