import mongoose from 'mongoose';
import env from './env.js';

let memoryServer = null;

/**
 * Connect to MongoDB. Uses an in-memory server when USE_MEMORY_DB=true so the
 * API can boot with zero infrastructure (handy for local dev / demos). In
 * production point MONGODB_URI at MongoDB Atlas (per the VelouraX spec §9.1).
 */
export async function connectDB() {
  let uri = env.mongoUri;

  if (env.useMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('🧪  Using in-memory MongoDB');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log(`🗄️   MongoDB connected (${env.useMemoryDb ? 'memory' : uri.replace(/\/\/.*@/, '//***@')})`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
