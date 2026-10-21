const path = require('path');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('./generated/prisma');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const connectionString = process.env.DATABASE_URL;

const isRemote =
  connectionString &&
  !connectionString.includes('localhost') &&
  !connectionString.includes('127.0.0.1');

let poolConfig = { connectionString };

if (isRemote) {
  // Strip any ?sslmode= query parameter — when pg sees sslmode=require it
  // enforces full certificate verification, which fails against Supabase's
  // self-signed CA. We instead supply ssl:{ rejectUnauthorized: false } at
  // the Pool level, which keeps the connection encrypted without rejecting
  // Supabase's certificate chain.
  const cleanConnectionString = connectionString.replace(
    /([?&])sslmode=[^&]+(&|$)/,
    (match, p1, p2) => (p2 ? p1 : '')
  );
  poolConfig = {
    connectionString: cleanConnectionString,
    ssl: { rejectUnauthorized: false },
  };
}

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Unexpected error on idle database client:', err.message);
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

module.exports = prisma;
