import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a name'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false,
  },
  phone: {
    type: String,
    required: [true, 'Please provide a phone number'],
  },
  address: {
    type: String,
    required: [true, 'Please provide an address'],
  },
  role: {
    type: String,
    enum: ['client', 'secretary', 'admin'],
    default: 'client',
  },
  
  // Secretary permissions
  permissions: {
    canViewOrders: { type: Boolean, default: false },
    canEditOrders: { type: Boolean, default: false },
    canUpdateStatus: { type: Boolean, default: false },
    canViewCustomers: { type: Boolean, default: false },
    canGenerateInvoices: { type: Boolean, default: false },
    canViewFinancials: { type: Boolean, default: false },
    canManageUsers: { type: Boolean, default: false },
  },
  
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method to compare password for login
userSchema.methods.comparePassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Set default permissions based on role
userSchema.pre('save', function(next) {
  if (this.role === 'admin') {
    // Admin has all permissions
    this.permissions = {
      canViewOrders: true,
      canEditOrders: true,
      canUpdateStatus: true,
      canViewCustomers: true,
      canGenerateInvoices: true,
      canViewFinancials: true,
      canManageUsers: true,
    };
  } else if (this.role === 'secretary') {
    // Secretary default permissions (can be customized)
    if (!this.permissions.canViewOrders) {
      this.permissions = {
        canViewOrders: true,
        canEditOrders: true,
        canUpdateStatus: true,
        canViewCustomers: true,
        canGenerateInvoices: true,
        canViewFinancials: false,
        canManageUsers: false,
      };
    }
  } else {
    // Client has no admin permissions
    this.permissions = {
      canViewOrders: false,
      canEditOrders: false,
      canUpdateStatus: false,
      canViewCustomers: false,
      canGenerateInvoices: false,
      canViewFinancials: false,
      canManageUsers: false,
    };
  }
  next();
});

const User = mongoose.model('User', userSchema);

export default User;
