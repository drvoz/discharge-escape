// Paste your Firebase web app config here (Firebase console → Project settings →
// Your apps → Web app → SDK setup and configuration → Config).
// These web keys are not secrets; access is controlled by firestore.rules.
// While apiKey still says REPLACE_ME the app runs in local DEMO mode.
export const firebaseConfig = {
  apiKey: 'AIzaSyBhoOotgwjJlvJJV0p1dgURDyPQon90YiA',
  authDomain: 'equimed-escape.firebaseapp.com',
  projectId: 'equimed-escape',
  storageBucket: 'equimed-escape.firebasestorage.app',
  messagingSenderId: '518309301504',
  appId: '1:518309301504:web:641ad4bb60934238b277e5',
};

// Google accounts allowed into the facilitator console.
// Keep this list in sync with isAdmin() in firestore.rules.
export const ADMIN_EMAILS = ['john@drvoz.com', 'javoz@uic.edu', 'elitzsey@uic.edu', 'simjockey@gmail.com'];

export const TEAM_COUNT = 6;
export const TEAM_IDS = Array.from({ length: TEAM_COUNT }, (_, i) => `t${i + 1}`);
export const DEFAULT_TEAM_NAMES = ['Team Krause', 'Team Griswold', 'Team Sheridan', 'Team Knoxville', 'Team Carver', 'Team Adams'];

export const isConfigured = () => !String(firebaseConfig.apiKey).includes('REPLACE');
