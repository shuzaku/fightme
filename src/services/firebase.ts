import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth'

const app = initializeApp({
    apiKey: 'AIzaSyCBxK55DQsogeGPMEr2TEWw5xsG6_HZtrg',
    authDomain: 'fightmelogin.firebaseapp.com',
    projectId: 'fightmelogin',
    storageBucket: 'fightmelogin.appspot.com',
    messagingSenderId: '1047017532667',
    appId: '1:1047017532667:web:67f9ee065d0b56909a545e',
})

// Logins are kept between visits. The site only uses email and password, so this
// leaves out the popup sign-in code that `getAuth` would bring along.
export const auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
})

// Firebase's own messages read like "Firebase: Error (auth/invalid-credential)."
const MESSAGES: Record<string, string> = {
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/user-not-found': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/missing-password': 'Please enter a password.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/email-already-in-use': 'That email address already has an account.',
    'auth/weak-password': 'Please use a password of at least 6 characters.',
    'auth/password-does-not-meet-requirements': 'Please choose a stronger password.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'Could not connect. Please check your internet and try again.',
    'auth/user-token-expired': 'Your login has expired. Please log in again.',
}

/** What to tell someone when signing in or up fails. */
export function authErrorMessage(error: any, fallback: string): string {
    const code = String((error && error.code) || '')
    if (MESSAGES[code]) return MESSAGES[code]
    return code.startsWith('auth/') ? fallback : (error && error.message) || fallback
}
