export interface DraftrTokenPalette {
  object_type: string;
  verb: string;
  modifier: string;
  target: string;
  type: string;
  name: string;
  name_fn: string;
  comment: string;
  string: string;
}

export interface DraftrTokens {
  dark: DraftrTokenPalette;
  light: DraftrTokenPalette;
}

export const draftrTokens: DraftrTokens = {
  dark: {
    object_type: '#f59e0b', // Amber 500
    verb: '#c084fc', // Purple 400
    modifier: '#34d399', // Emerald 400
    target: '#2dd4bf', // Teal 400
    type: '#38bdf8', // Sky 400
    name: '#f1f5f9', // Slate 100
    name_fn: '#fde047', // Yellow 400
    comment: '#94a3b8', // Slate 400
    string: '#fb7185', // Rose 400
  },
  light: {
    object_type: '#b45309', // Amber 700
    verb: '#7e22ce', // Purple 700
    modifier: '#047857', // Emerald 700
    target: '#0f766e', // Teal 700
    type: '#0284c7', // Sky 700
    name: '#0f172a', // Slate 900
    name_fn: '#a16207', // Yellow 700
    comment: '#64748b', // Slate 500
    string: '#be123c', // Rose 700
  },
};
