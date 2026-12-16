import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { loadEnv } from '../config/env.js';
import { User } from '../models/index.js';
import { seedDemoData } from '../modules/demo/demo.service.js';

const DEMO_EMAIL = 'demo@boxtracker.app';
const DEMO_PASSWORD = 'DemoUser123!';
const DEMO_NAME = 'BoxTracker Demo';

async function main() {
  const env = loadEnv();
  await connectDatabase(env.MONGODB_URI);

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, env.BCRYPT_ROUNDS);
    user = await User.create({
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      passwordHash,
      status: 'active',
      preferences: {
        aiConsent: true,
        defaultTrackingEnabled: true,
        timezone: env.APP_TIMEZONE || 'Asia/Kolkata'
      }
    });
    console.log(`Created demo user: ${DEMO_EMAIL}`);
  } else {
    console.log(`Demo user already exists: ${DEMO_EMAIL}`);
  }

  const result = await seedDemoData(String(user._id));
  console.log('Demo seed result:', result);
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error('Failed to seed demo user:', err.message);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
