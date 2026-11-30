// The programs the factory runs, found on PATH on purpose: the ones
// installed on this computer.

// The GitHub CLI, the one installed and signed in on this computer.
export const GH = "gh";

// npx, the one installed with Node, which fetches Playwright (its MCP server
// and its screenshot command) once and keeps it. Started through the
// launcher's resolveCommand, so Windows finds it too.
export const NPX = "npx";
