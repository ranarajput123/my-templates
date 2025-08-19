#!/usr/bin/env ts-node

import * as dotenv from 'dotenv';
import { promises as fs } from 'fs';
import * as path from 'path';
import fetch from 'cross-fetch';
import { promisify } from 'util';
import { exec as execCb } from 'child_process';
import * as readline from 'readline';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

dotenv.config();
const exec = promisify(execCb);

/**
 * Simple prompt via stdin/stdout - for providing your Github Token if missing
 */
function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    })
  );
}

async function main() {
  let token = process.env.GITHUB_TOKEN;
  if (!token) {
    token = await prompt('GITHUB_TOKEN not set. Enter your GitHub token: ');
    if (!token) {
      console.error('A GitHub token is required. Exiting.');
      process.exit(1);
    }
    process.env.GITHUB_TOKEN = token;
  }

  // 2. Parse CLI args via yargs
  const argv = yargs(hideBin(process.argv))
    .option('repo', {
      type: 'string',
      demandOption: true,
      describe: 'GitHub repository (e.g. my-org/my-repo)',
    })
    .option('filePath', {
      type: 'string',
      demandOption: true,
      describe: 'Path to the OpenAPI file in the repo',
    })
    .option('outputName', {
      type: 'string',
      demandOption: true,
      describe: 'Base name for output files (without extension)',
    })
    .option('namespace', {
      type: 'string',
      default: 'Components', // <— default here
      describe: 'Top-level namespace for generated types',
    })
    .strict()
    .parseSync();

  const { repo, filePath, outputName, namespace } = argv;

  // 3. Set up paths
  const projectRoot = path.resolve(__dirname, '..');
  const specDir = path.join(projectRoot, 'spec');
  const genDir = path.join(projectRoot, 'src', '__generated__');

  //derive extension from the fetched openapi schema in the repo
  const ext = path.extname(filePath) || '.yaml';

  const schemaPath = path.join(specDir, `${outputName}${ext}`);
  const dtsPath = path.join(genDir, `${outputName}.d.ts`);

  // 3) Ensure output dirs exist
  await fs.mkdir(specDir, { recursive: true });
  await fs.mkdir(genDir, { recursive: true });

  // 4) Fetch raw OpenAPI YAML from GitHub
  console.log(`Fetching https://api.github.com/repos/${repo}/contents/${filePath}`);
  const res = await fetch(`https://api.github.com/repos/${repo}/contents/${filePath}`, {
    headers: {
      Authorization: `token ${token}`,
      Accept: 'application/vnd.github.v3.raw',
    },
  });
  if (!res.ok) {
    throw new Error(`GitHub fetch failed: ${res.status} ${res.statusText}`);
  }
  const rawSchema = await res.text();
  await fs.writeFile(schemaPath, rawSchema, 'utf8');
  console.log(`✔ OpenAPI spec written to ${schemaPath}`);

  // 5) Run dtsgen
  console.log(`Generating TS types → ${dtsPath}`);
  const { stdout, stderr } = await exec(`yarn dtsgen --out ${dtsPath} ${schemaPath}`, {
    cwd: projectRoot,
  });
  process.stdout.write(stdout);
  process.stderr.write(stderr);

  // 6) Rewrite top-level namespace
  console.log(`Rewriting namespace to "${namespace}"`);
  let content = await fs.readFile(dtsPath, 'utf8');
  // This replacement can be generalised if required
  content = content.replace(/^declare\s+namespace\s+Components/m, `export namespace ${namespace}`);
  // Export Paths
  content = content.replace(/^declare\s+namespace\s+Paths/m, `export namespace Paths`);

  // If the user asked for a custom namespace, rewrite *all* references
  if (namespace !== 'Components') {
    // Turn every stand-alone “Components” into your namespace,
    // e.g. Components.Schemas.AdjustBalanceRequest → RetailPaygBalance.Schemas.AdjustBalanceRequest
    content = content.replace(/\bComponents\b/g, namespace);
  }

  await fs.writeFile(dtsPath, content, 'utf8');
  console.log(`✔ Namespace updated in ${dtsPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
