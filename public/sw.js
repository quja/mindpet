self.addEventListener('install', (event) => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  clients.claim()
})

// Minimal fetch handler — expand caching strategies later.
self.addEventListener('fetch', (event) => {
  // default: let network handle it
})
