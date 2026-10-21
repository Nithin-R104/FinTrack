const prisma = require('./db');

async function testConnection() {
  try {
    const userCount = await prisma.users.count();
    console.log('✅ DATABASE CONNECTED SUCCESSFULLY! User count in Supabase:', userCount);
  } catch (error) {
    console.error('❌ DATABASE CONNECTION FAILED');
    console.error(error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();
