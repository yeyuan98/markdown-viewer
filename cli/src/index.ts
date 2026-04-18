#!/usr/bin/env node

import { Command, CommanderError } from "commander";
import { createPostCommand } from "./commands/post.js";
import { ApiClient } from "./lib/api.js";

const program = new Command();

program
  .name("md")
  .description("CLI for markdown-viewer post management")
  .version("1.0.0")
  .option("--server <url>", "API base URL", "http://localhost:3003")
  .option("--token <token>", "Bearer auth token", process.env.API_AUTH_TOKEN || "")
  .option("--json", "Output JSON instead of human-readable text", false);

program.hook("preAction", (thisCommand) => {
  const opts = thisCommand.opts();
  if (!opts.token) {
    throw new Error(
      "Auth token is required. Use --token <token> or set API_AUTH_TOKEN env var."
    );
  }
});

const getClient = (): ApiClient => {
  const opts = program.opts();
  return new ApiClient(opts.server, opts.token);
};

const jsonMode = (): boolean => {
  return program.opts().json as boolean;
};

const postCmd = createPostCommand(getClient, jsonMode);
program.addCommand(postCmd);
postCmd.copyInheritedSettings(program);

program.exitOverride();

program.parseAsync(process.argv).catch((err: Error) => {
  if (err instanceof CommanderError) {
    process.exitCode = err.exitCode;
    if (err.exitCode !== 0) {
      console.error(`error: ${err.message}`);
    }
    return;
  }
  process.exitCode = 1;
  console.error(`Error: ${err.message}`);
});
