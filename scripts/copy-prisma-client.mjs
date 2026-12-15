// Purpose: Copies the generated Prisma client and runtime assets into dist after compilation. Makes the production build self-contained for Prisma imports.
import { cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const generatedClientSource = fileURLToPath(new URL('../src/generated/prisma/', import.meta.url));
const generatedClientOutput = fileURLToPath(new URL('../dist/generated/prisma/', import.meta.url));

await cp(generatedClientSource, generatedClientOutput, { recursive: true, force: true });
