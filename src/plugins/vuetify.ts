import 'vuetify/styles';
import '@/styles/vuetify.css';
import { createVuetify } from 'vuetify';
import {
  VAlert, VApp, VAutocomplete, VBtn, VCard, VCardActions, VCardText, VCardTitle,
  VChip, VCombobox, VDialog, VFileInput, VIcon, VRadio, VRadioGroup, VSelect,
  VSnackbar, VSpacer, VSwitch, VTextField, VTextarea,
} from 'vuetify/components';

const underlined = { variant: 'underlined', color: 'primary' } as const;

export default createVuetify({
  // Only the components the site uses; add any new <v-...> tag here.
  components: {
    VAlert, VApp, VAutocomplete, VBtn, VCard, VCardActions, VCardText, VCardTitle,
    VChip, VCombobox, VDialog, VFileInput, VIcon, VRadio, VRadioGroup, VSelect,
    VSnackbar, VSpacer, VSwitch, VTextField, VTextarea,
  },
  defaults: {
    VTextField: underlined,
    VTextarea: underlined,
    VSelect: underlined,
    VCombobox: underlined,
    VAutocomplete: underlined,
    VFileInput: underlined,
  },
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        colors: {
          primary: '#1976d2', secondary: '#424242', accent: '#82b1ff', error: '#ff5252',
          info: '#2196f3', success: '#4caf50', warning: '#fb8c00',
        },
      },
      dark: {
        dark: true,
        colors: {
          surface: '#1e1e1e', primary: '#2196f3', secondary: '#424242', accent: '#ff4081',
          error: '#ff5252', info: '#2196f3', success: '#4caf50', warning: '#fb8c00',
        },
      },
    },
  },
});
