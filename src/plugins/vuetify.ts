import Vue from 'vue';
import Vuetify, {
  VAlert, VApp, VAutocomplete, VBtn, VCard, VCardActions, VCardText, VCardTitle,
  VChip, VCombobox, VDialog, VFileInput, VIcon, VRadio, VRadioGroup, VSelect,
  VSnackbar, VSpacer, VSwitch, VTextField, VTextarea,
} from 'vuetify/lib';

// Only the components the site uses; add any new <v-...> tag here.
Vue.use(Vuetify, {
  components: {
    VAlert, VApp, VAutocomplete, VBtn, VCard, VCardActions, VCardText, VCardTitle,
    VChip, VCombobox, VDialog, VFileInput, VIcon, VRadio, VRadioGroup, VSelect,
    VSnackbar, VSpacer, VSwitch, VTextField, VTextarea,
  },
});

export default new Vuetify({
});
