// Create Admin User Script (ES Module Version)
// Save this as: create-admin.mjs in your backend folder
// Run with: node create-admin.mjs

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

dotenv.config();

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
      console.log('Admin user already exists!');
      
      // Update to admin if not already
      if (existingAdmin.role !== 'admin') {
        existingAdmin.role = 'admin';
        await existingAdmin.save();
        console.log('✓ Updated existing user to admin role');
      }
      
      console.log('\n✅ Admin Credentials:');
      console.log('Email: admin@carpetcure.com');
      console.log('Password: admin123');
      console.log('Role: admin');
      
    } else {
      // Create new admin user
      console.log('Creating admin user...');
      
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
      console.log('Email: admin@carpetcure.com');
      console.log('Password: admin123');
      console.log('Role: admin');
      console.log(`ID: ${admin._id}`);
    }
    
    await mongoose.connection.close();
    console.log('\n✓ Connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin:', error);
    process.exit(1);
  }
}

createAdmin();
