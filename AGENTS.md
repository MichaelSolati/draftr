# draftr Repository Agent Guidelines

## 1. Monorepo Quality Gates & Verification
Before committing or marking tasks complete, all agents must verify that the monorepo quality gates pass:

1. **Type Checking**: `npm run lint:typescript` must report 0 type errors.
2. **Linting & Code Style**: `npm run lint:gts` and `npm run lint` must report 0 errors and 0 warnings.
3. **Duplicate Code Scan**: `npm run dupes` (`jscpd`) must report 0 duplicate clones above threshold.
4. **Test Suite & Coverage**: `npm test` and `npm run coverage` must pass with line coverage $\ge 80\%$.
5. **Production Builds**: `npm run build` must succeed without compilation errors.
6. **Dependency Consistency**: `npm run lint:syncpack` must report 0 version mismatches and formatting errors.
7. **Commit Format**: All commit messages must strictly follow the Conventional Commits specification (`feat: ...`, `fix: ...`, `chore: ...`).

---

## 2. Knowledge Graph (`graphify`)
This project maintains a codebase knowledge graph at `graphify-out/` with node clusters, community structure, and cross-file relationships:

- For codebase questions, first run `graphify query "<question>"` when `graphify-out/graph.json` exists.
- Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts.
- If `graphify-out/wiki/index.md` exists, use it for broad navigation instead of raw source browsing.
- Read `graphify-out/GRAPH_REPORT.md` only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
