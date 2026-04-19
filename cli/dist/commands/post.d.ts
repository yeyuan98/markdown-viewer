import { Command } from "commander";
import { ApiClient } from "../lib/api.js";
export declare function createPostCommand(getClient: () => ApiClient, jsonMode: () => boolean): Command;
