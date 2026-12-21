
import { defineConfig } from 'vitepress';

// https://vitepress.dev/reference/site-config
export default defineConfig({
  lang: 'en-US',
  title: 'Jitar Docs',
  description: 'Documentation of Jitar, the distributed runtime for JavaScript and TypeScript.',
  lastUpdated: true,
  ignoreDeadLinks: [
    // ignore all localhost links
    /^https?:\/\/localhost/,
    // served from the public folder
    /^\/llms\.txt$/
  ],
  head: [
    ['link', { rel: 'icon', type: 'image/png', href: '/icon.png' }]
  ],
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    outline: [2, 3],

    nav: [
      { text: 'Guide', link: '/introduction/what-is-jitar', activeMatch: '^/(introduction|concepts|develop|deploy|integrate)/' },
      { text: 'Reference', link: '/reference/cli', activeMatch: '^/reference/' },
      { text: 'Examples', link: '/more/examples' },
      { text: 'jitar.dev', link: 'https://jitar.dev' }
    ],

    sidebar: [
      {
        text: 'Getting started',
        items: [
          { text: 'What is Jitar?', link: '/introduction/what-is-jitar' },
          { text: 'Quick start', link: '/introduction/quick-start' },
          { text: 'How it works', link: '/introduction/how-it-works' },
          { text: 'Add to an existing project', link: '/introduction/existing-project' }
        ]
      },
      {
        text: 'Concepts',
        items: [
          { text: 'Functions', link: '/concepts/functions' },
          { text: 'Segments', link: '/concepts/segments' },
          { text: 'Services', link: '/concepts/services' },
          { text: 'Data transport', link: '/concepts/data-transport' },
          { text: 'Resources', link: '/concepts/resources' }
        ]
      },
      {
        text: 'Develop',
        items: [
          { text: 'Project structure', link: '/develop/project-structure' },
          { text: 'Frontend integration', link: '/develop/frontend' },
          { text: 'Middleware', link: '/develop/middleware' },
          { text: 'Security', link: '/develop/security' },
          { text: 'Error handling', link: '/develop/error-handling' },
          { text: 'Validation', link: '/develop/validation' },
          { text: 'State and consistency', link: '/develop/state-and-consistency' },
          { text: 'Set up and tear down', link: '/develop/setup-and-teardown' },
          { text: 'Health checks', link: '/develop/health-checks' },
          { text: 'Testing and debugging', link: '/develop/testing-and-debugging' }
        ]
      },
      {
        text: 'Deploy',
        items: [
          { text: 'Topologies', link: '/deploy/topologies' },
          { text: 'Load balancing and failover', link: '/deploy/load-balancing' },
          { text: 'Securing a deployment', link: '/deploy/security' },
          { text: 'Monitoring', link: '/deploy/monitoring' }
        ]
      },
      {
        text: 'Integrate',
        items: [
          { text: 'RPC API', link: '/integrate/rpc-api' },
          { text: 'JavaScript client', link: '/integrate/javascript-client' }
        ]
      },
      {
        text: 'Reference',
        items: [
          { text: 'CLI', link: '/reference/cli' },
          { text: 'Project configuration', link: '/reference/project-configuration' },
          { text: 'Segment configuration', link: '/reference/segment-configuration' },
          { text: 'Service configuration', link: '/reference/service-configuration' },
          { text: 'HTTP API', link: '/reference/http-api' },
          { text: 'JavaScript API', link: '/reference/javascript-api' },
          { text: 'Vite plugin', link: '/reference/vite-plugin' },
          { text: 'Errors', link: '/reference/errors' },
          { text: 'Glossary', link: '/reference/glossary' }
        ]
      },
      {
        text: 'More',
        items: [
          { text: 'Examples', link: '/more/examples' },
          { text: 'AI coding agents', link: '/more/ai-agents' },
          { text: 'Upgrading', link: '/more/upgrading' },
          { text: 'Migrating away', link: '/more/migrate-away' },
          { text: 'Community', link: '/more/community' },
          { text: 'About', link: '/more/about' }
        ]
      }
    ],

    search: {
      provider: 'local'
    },

    editLink: {
      pattern: 'https://github.com/MaskingTechnology/jitar/edit/main/documentation/docs/:path',
      text: 'Edit this page on GitHub'
    },

    socialLinks: [
      { icon: 'discord', link: 'https://discord.gg/Bqwy8azp5R' },
      { icon: 'github', link: 'https://github.com/MaskingTechnology/jitar' },
      { icon: 'npm', link: 'https://www.npmjs.com/package/jitar' }
    ],

    footer: {
      message: 'Jitar is a project by Masking Technology. Released under the MIT License.',
      copyright: 'Copyright © 2024 - present Masking Technology B.V.'
    }
  }
});
