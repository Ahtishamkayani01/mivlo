import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// 1. The adapter: uses the "pg" package to talk to Postgres
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

// 2. The Prisma client: what controllers use (prisma.user.create...)
export const prisma = new PrismaClient({ adapter });

export const connectDB = async (): Promise<void> => {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is  not defined in .env");
  }
  await prisma.$connect();
  console.log("✅ Postgres connected");
};
