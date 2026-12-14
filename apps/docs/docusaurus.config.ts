import fs from 'node:fs';
import path from 'node:path';

import type * as Preset from '@docusaurus/preset-classic';
import type {Config} from '@docusaurus/types';
import {draftrDarkPrismTheme, draftrLightPrismTheme} from '@draftr/theme';

const {version: DOCS_VERSION} = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')
) as {version: string};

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
    [
      '@signalwire/docusaurus-plugin-llms-txt',
      {
        siteTitle: 'draftr',
        siteDescription:
          'Declarative architecture specification language, interactive visual canvas, and architectural linter for software systems.',
        depth: 2,
        onRouteError: 'throw',
        optionalLinks: [
          {
            title: 'draftr Web App',
            url: 'https://michaelsolati.github.io/draftr/',
            description:
              'Interactive browser editor and visual architecture canvas with Mermaid export and coding agent handoff.',
          },
          {
            title: 'GitHub Repository',
            url: 'https://github.com/MichaelSolati/draftr',
            description:
              'Monorepo source code for @draftr/core, @draftr/theme, @draftr/language-service, @draftr/canvas, web app, VS Code extension, and agent skill.',
          },
          {
            title: 'Agent Skill (SKILL.md)',
            url: 'https://raw.githubusercontent.com/MichaelSolati/draftr/main/skills/draftr/SKILL.md',
            description:
              'Machine-readable coding agent skill instructions for writing, validating, and handing off specs with the draftr CLI.',
          },
        ],
        content: {
          enableMarkdownFiles: true,
          enableLlmsFullTxt: true,
          relativePaths: false,
          includeBlog: false,
          includePages: false,
          includeDocs: true,
        },
      },
    ],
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
          href: `https://github.com/MichaelSolati/draftr/releases/tag/v${DOCS_VERSION}`,
          label: `v${DOCS_VERSION}`,
          position: 'right',
          className: 'navbar-version-badge',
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
      copyright: `Copyright © ${new Date().getFullYear()} draftr v${DOCS_VERSION}. Built with Docusaurus.`,
    },
    prism: {
      theme: draftrLightPrismTheme,
      darkTheme: draftrDarkPrismTheme,
      additionalLanguages: ['bash', 'typescript', 'json', 'mermaid'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
