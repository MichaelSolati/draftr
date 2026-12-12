import type * as Preset from '@docusaurus/preset-classic';
import type {Config} from '@docusaurus/types';
import {draftrDarkPrismTheme, draftrLightPrismTheme} from '@draftr/theme';

const config: Config = {
  title: 'draftr Docs',
  tagline: 'Declarative Architecture Specification Language & Visual Canvas',
  favicon: 'img/favicon.svg',

  url: 'https://michaelsolati.github.io',
  baseUrl: process.env.DOCS_BASE_URL || '/draftr/docs/',

  organizationName: 'MichaelSolati',
  projectName: 'draftr',

  onBrokenLinks: 'throw',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  clientModules: [require.resolve('./src/prism-draftr.ts')],
  plugins: [
    function allowExtensionlessWorkspaceEsm() {
      return {
        name: 'draftr-esm-resolve',
        configureWebpack() {
          return {
            module: {
              rules: [
                {
                  test: /\.m?js$/,
                  resolve: {
                    fullySpecified: false,
                  },
                },
              ],
            },
          };
        },
      };
    },
  ],
  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: '/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: {
      defaultMode: 'dark',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'draftr',
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docsSidebar',
          position: 'left',
          label: 'Documentation',
        },
        {
          href: 'https://michaelsolati.github.io/draftr/',
          label: 'Launch App',
          position: 'right',
        },
        {
          href: 'https://github.com/MichaelSolati/draftr',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Docs',
          items: [
            {
              label: 'Overview',
              to: '/',
            },
            {
              label: 'Syntax Guide',
              to: '/syntax/overview',
            },
            {
              label: 'Quick Reference',
              to: '/reference/quick-reference',
            },
          ],
        },
        {
          title: 'Project',
          items: [
            {
              label: 'Web App',
              href: 'https://michaelsolati.github.io/draftr/',
            },
            {
              label: 'GitHub',
              href: 'https://github.com/MichaelSolati/draftr',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} draftr. Built with Docusaurus.`,
    },
    prism: {
      theme: draftrLightPrismTheme,
      darkTheme: draftrDarkPrismTheme,
      additionalLanguages: ['bash', 'typescript', 'json', 'mermaid'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
