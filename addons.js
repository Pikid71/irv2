// path: /ir-beta/addons.js
require('dotenv').config({ quiet: true });

// console.log timestamp
const oglog = console.log;
console.log = function(...args) {
    const timestamp = new Date().toLocaleTimeString({ timeZone: 'America/Los_Angeles' });
    const datestamp = new Date().toLocaleDateString({ timeZone: 'America/Los_Angeles' });
    oglog(`[${datestamp} ${timestamp}]    `, ...args);
}

console.log('addons.js loaded');