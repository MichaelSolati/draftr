# Knowledge Graph Protocol (graphify)

This repository maintains an AST-level knowledge graph at `graphify-out/graph.json`.

Before conducting wide source file searches or exploring architecture:
1. Run `graphify query "<question>"` to discover relevant files and symbols.
2. Run `graphify path "<from>" "<to>"` to trace call or dependency relationships.
3. If `graphify-out/wiki/index.md` exists, consult it for conceptual architecture navigation.
4. After making code changes, update the graph with `npm run graphify` or `graphify update .`.
