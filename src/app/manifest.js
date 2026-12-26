export default function manifest() {
  return {
    name: 'ZR-ROUTER - AI Infrastructure Management',
    short_name: 'ZR-ROUTER',
    description: 'One endpoint for all your AI providers. Manage keys, monitor usage, and scale effortlessly.',
    id: '/',
    start_url: '/',
    display: 'standalone',
    background_color: '#05070b',
    theme_color: '#05070b',
    orientation: 'portrait-primary',
    categories: ['productivity', 'utilities'],
    icons: [
      {
        src: '/icons/icon-192.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
      },
      {
        src: '/icons/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
      },
      {
        src: '/icons/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  }
}
