import mongoose from 'mongoose';

/**
 * Connect to MongoDB using Mongoose.
 * Throws if MONGO_URI is missing or connection fails.
 */
export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri || uri.includes('<db_password>')) {
    throw new Error(
      'Valid MONGO_URI is required in server/.env (replace <db_password> with your Atlas password).'
    );
  }

  const conn = await mongoose.connect(uri);
  return conn;
}
