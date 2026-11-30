// The explorer's tool for handing the exploration off, on the team's yes:
// as the Hand off button does, or split into smaller cards (split.ts).

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { toolAnswer } from "../../mcp.ts";

export function addHandOffTool(
  server: McpServer,
  handOff: (split: boolean) => Promise<string>,
) {
  server.registerTool(
    "hand_off",
    {
      description:
        "Hand the exploration off to the factory, as the Hand off button does: the agreed prototype (and its variant) becomes a card in To do, the go-ahead to build it, and the exploration closes. Only after the team said yes to handing it off. With a prototype on the board, it must be agreed first (agree, with the variant chosen, in an earlier step): the builder builds from its code and look, and a prototype that is not agreed is refused, unless the team wants it gone: take it off the board (`remove_thing`) first. An idea that changes no screen (how something works, a rule) and has no prototype is handed off from the board's agreed choices, notes and diagrams. The spec comes with an estimate of the builder's time: longer than the team's limit, no card is made and it is kept for later; the answer says so, and you ask the team whether to build it now anyway (call this again: Build now) or keep exploring to make it smaller. When the spec writer split it into smaller parts, the answer says how many: the team may then split it (call this again with split), each part a card in To do that waits for the one before.",
      inputSchema: {
        split: z
          .boolean()
          .optional()
          .describe(
            "Kept for later with parts, on the team's yes to splitting it: hand it off as its parts' cards.",
          ),
      },
    },
    ({ split }) => toolAnswer(() => handOff(split === true)),
  );
}
