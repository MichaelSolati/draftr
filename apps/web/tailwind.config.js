import {canvasTailwindPreset} from '../../packages/canvas/tailwind.config.js';

/** @type {import('tailwindcss').Config} */
export default {
  presets: [canvasTailwindPreset],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    '../../packages/canvas/src/**/*.{ts,tsx}',
  ],
};
