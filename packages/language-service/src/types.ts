export interface AutocompleteItem {
  label: string;
  kind:
    | 'keyword'
    | 'class'
    | 'method'
    | 'type'
    | 'table'
    | 'api'
    | 'event'
    | 'state';
  insertText: string;
  detail?: string;
}

export interface ActiveTokenInfo {
  prefix: string;
  line: string;
  col: number;
  isAfterArrowOrCall: boolean;
  isAfterColon: boolean;
  isSubBullet: boolean;
  isLineStart: boolean;
}

export interface ReferencedItem {
  id: string;
  name: string;
  member?: string;
  kind:
    | 'class'
    | 'table'
    | 'api'
    | 'event'
    | 'ui'
    | 'state'
    | 'type'
    | 'function';
}

export interface SemanticToken {
  line: number;
  startChar: number;
  length: number;
  tokenType: number;
  tokenModifiers?: number;
}
