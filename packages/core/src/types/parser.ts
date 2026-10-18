import type {
  ApiRouteSpec,
  ClassSpec,
  ConnectionEdge,
  EventSpec,
  FunctionSpec,
  ParserDiagnostic,
  StateSpec,
  TableSpec,
  UIComponentSpec,
} from './spec';

export interface ParseResult {
  classes: ClassSpec[];
  uiComponents: UIComponentSpec[];
  tables: TableSpec[];
  apiRoutes: ApiRouteSpec[];
  events: EventSpec[];
  states: StateSpec[];
  functions?: FunctionSpec[];
  connections: ConnectionEdge[];
  diagnostics: ParserDiagnostic[];
}

export interface ParseContext {
  text: string;
  result: ParseResult;
  getLine: (pos: number) => number;
  currentUI: string[];
}
