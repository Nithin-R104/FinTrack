const path = require('path');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('./generated/prisma');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Prefer pooler URL if direct db.*.supabase.co is provided (to avoid IPv6 ENOTFOUND on IPv4 hosts)
let connectionString = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;

if (process.env.DATABASE_URL && process.env.DATABASE_URL.includes('pooler.supabase.com')) {
  connectionString = process.env.DATABASE_URL;
}

if (!connectionString) {
  throw new Error('DATABASE_URL or SUPABASE_DATABASE_URL must be configured');
}

// Sanitize URL: if password contains %23 that is not double-encoded, encode it so pg parser doesn't corrupt it
const match = connectionString.match(/^(postgres(?:ql)?:\/\/[^:]+:)([^@]+)(@.+)$/);
if (match) {
  let pw = match[2];
  if (pw.includes('%23') && !pw.includes('%2523')) {
    pw = pw.replace(/%23/g, '%2523');
    connectionString = `${match[1]}${pw}${match[3]}`;
  }
}

// Convert direct IPv6 Supabase hosts to IPv4 pooler to avoid ENOTFOUND on IPv4 hosts (such as Render)
const directMatch = connectionString.match(/^(postgres(?:ql)?:\/\/)([^:]+):([^@]+)@db\.([a-z0-9]+)\.supabase\.co(?::\d+)?(\/[^?]+)(.*)$/);
if (directMatch) {
  const proto = directMatch[1];
  let user = directMatch[2];
  const pw = directMatch[3];
  const ref = directMatch[4];
  const path = directMatch[5];
  const query = directMatch[6];
  if (!user.includes('.')) {
    user = `${user}.${ref}`;
  }
  connectionString = `${proto}${user}:${pw}@aws-0-ap-southeast-2.pooler.supabase.com:5432${path}${query}`;
}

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
