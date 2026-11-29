// Prototype "Quieter factory messages": which variant and which made-up state
// show, chosen by the page address (?variant=A|B|C, ?state=empty|long|many),
// read when the app loads and kept for the visit. Nothing in the app shows
// or switches them.

export type Variant = "A" | "B" | "C";
export type DemoState = "usual" | "empty" | "long" | "many";

function kept(name: string, allowed: readonly string[], first: string) {
  const asked = new URLSearchParams(window.location.search).get(name);
  const key = `proto-quieter-${name}`;
  if (asked && allowed.includes(asked)) sessionStorage.setItem(key, asked);
  // A state is not kept: without ?state= the usual one shows.
  if (name === "state") return asked && allowed.includes(asked) ? asked : first;
  return sessionStorage.getItem(key) ?? first;
}

export const VARIANT = kept("variant", ["A", "B", "C"], "A") as Variant;
export const DEMO_STATE = kept(
  "state",
  ["usual", "empty", "long", "many"],
  "usual",
) as DemoState;
