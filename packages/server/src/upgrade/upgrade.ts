// Brings a company's factory to the core it runs on: the migrations of every
// release after the factory's version, in order; then what the factory owns
// in the project, refreshed every time (the skills, the kits' MCP
// servers, the project files the core owns: project-files.ts); the new version in factory.json; and the factory's checks.

import {
  compareVersions,
  CORE_VERSION,
  FIRST_VERSION,
  loadFactory,
  saveCompany,
} from "@software-factory/core";
import { checkKnowledge } from "../knowledge-check.ts";

import { installSkills } from "../install-skills.ts";
import { renamedSkills } from "./renamed-skills.ts";
import { addKitServers } from "../kit-servers.ts";
import { projectFilesSaid } from "../project-files.ts";
import { themeProblems } from "../theme-check.ts";
import {
  companyOf,
  type Migration,
  MIGRATIONS,
  type UpgradeContext,
} from "./migrations.ts";

export type Upgraded = {
  from: string;
  to: string;
  done: string[];
  left: string[];
  problems: string[];
};

export async function upgradeFactory(
  context: UpgradeContext,
  to = CORE_VERSION,
  migrations: Migration[] = MIGRATIONS,
): Promise<Upgraded> {
  const { project, root, kits } = context;
  const from = companyOf(root).core ?? FIRST_VERSION;
  const due = migrations.filter(
    (m) =>
      compareVersions(m.version, from) > 0 &&
      compareVersions(m.version, to) <= 0,
  );
  const done: string[] = [];
  const left: string[] = [];
  for (const migration of due) {
    const result = migration.run(context);
    done.push(...result.done);
    left.push(...result.left);
  }
  const skills = installSkills(project);
  if (skills.length > 0)
    done.push(`Refreshed the skills (${String(skills.length)} folders).`);
  done.push(...renamedSkills(root).done);
  const used = new Set(companyOf(root).kits);
  const servers = addKitServers(
    project,
    kits.filter((kit) => used.has(kit.id)),
  );
  if (servers.length > 0)
    done.push(`Added the MCP servers ${servers.join(", ")} to .mcp.json.`);
  const files = projectFilesSaid(project, companyOf(root).name, to);
  done.push(...files.done);
  left.push(...files.left);
  if (compareVersions(to, from) > 0)
    saveCompany(root, { ...companyOf(root), core: to });
  return { from, to, done, left, problems: await problemsOf(context) };
}

// What the factory's checks find after the upgrade.
async function problemsOf({
  project,
  root,
  kits,
  extensions,
}: UpgradeContext): Promise<string[]> {
  const loaded = loadFactory(root, { kits, extensions });
  const docs = await checkKnowledge(root);
  return [
    ...("problem" in loaded ? [loaded.problem] : loaded.problems),
    ...themeProblems(project),
    ...docs.faults,
  ];
}
