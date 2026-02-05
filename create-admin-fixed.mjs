// Create Admin User Script (ES Module Version with .env fix)
// Save this as: create-admin.mjs in your backend folder
// Run with: node create-admin.mjs

import { config } from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from current directory
config({ path: join(__dirname, '.env') });

// Check if MONGO_URI is loaded
if (!process.env.MONGO_URI) {
  console.error('❌ Error: MONGO_URI not found in .env file');
  console.log('\nPlease make sure you have a .env file with:');
  console.log('MONGO_URI=your-mongodb-connection-string');
  console.log('\nCurrent directory:', __dirname);
  process.exit(1);
}

console.log('✓ Environment variables loaded');
console.log('✓ MongoDB URI found');

// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  role: { type: String, enum: ['client', 'admin'], default: 'client' },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model('User', userSchema);

async function createAdmin() {
  try {
    // Connect to MongoDB
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✓ MongoDB connected');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@carpetcure.com' });
    
    if (existingAdmin) {
      console.log('ℹ️  Admin user already exists!');
      
      // Update to admin if not already
      if (existingAdmin.role !== 'admin') {
        existingAdmin.role = 'admin';
        await existingAdmin.save();
        console.log('✓ Updated existing user to admin role');
      }
      
      // Update password to admin123
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      existingAdmin.password = hashedPassword;
      await existingAdmin.save();
      console.log('✓ Password reset to: admin123');
      
      console.log('\n✅ Admin Credentials:');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('Email:    admin@carpetcure.com');
      console.log('Password: admin123');
      console.log('Role:     admin');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
    } else {
      // Create new admin user
      console.log('Creating new admin user...');
      
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);
      
      const admin = await User.create({
        name: 'Admin User',
        email: 'admin@carpetcure.com',
        phone: '+961 3 102 536',
        address: 'Beirut, Lebanon',
        password: hashedPassword,
        role: 'admin',
      });
      
      console.log('✓ Admin user created successfully!');
      console.log('\n✅ Admin Credentials:');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('Email:    admin@carpetcure.com');
      console.log('Password: admin123');
      console.log('Role:     admin');
      console.log(`ID:       ${admin._id}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    }
    
    await mongoose.connection.close();
    console.log('\n✓ Connection closed');
    console.log('\n🎉 Done! You can now login at: http://localhost:5173/login');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    if (error.code === 11000) {
      console.log('\nℹ️  Email already exists in database');
    }
    await mongoose.connection.close();
    process.exit(1);
  }
}

createAdmin();
