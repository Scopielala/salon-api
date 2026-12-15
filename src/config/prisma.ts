// Purpose: Builds the Prisma client with the PostgreSQL driver adapter. Connects application repositories to the configured database.
import prismaPkg from '../generated/prisma/index.js';
import { PrismaPg } from '@prisma/adapter-pg';

const { PrismaClient } = prismaPkg;

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

export default prisma;
