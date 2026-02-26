import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true,
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  carpet: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Carpet',
    required: true,
  },
  serviceType: {
    type: String,
    enum: ['basic', 'deep', 'premium'],
    required: true,
  },
  pickupDate: {
    type: Date,
    required: true,
  },
  pickupTime: {
    type: String,
    enum: ['morning', 'afternoon', 'evening'],
    required: true,
  },
  location: {
    address: String,
    building: String,
    floor: String,
    apartment: String,
    notes: String,
  },
  addOns: [{
    type: String,
  }],
  
  // Initial price (from booking)
  initialPrice: {
    type: Number,
    required: true,
  },
  
  // Work details (filled by admin/secretary)
  workDetails: {
    workDone: {
      type: String,
      default: '',
    },
    workNeeded: {
      type: String,
      default: '',
    },
    additionalWork: [{
      description: String,
      cost: Number,
    }],
    laborCost: {
      type: Number,
      default: 0,
    },
    materialsCost: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  
  // Final price calculation
  finalPrice: {
    type: Number,
    default: 0,
  },
  
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'picked-up', 'in-progress', 'completed', 'ready-for-delivery', 'delivered', 'cancelled'],
    default: 'pending',
  },
  
  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'refunded'],
    default: 'pending',
  },
  
  paymentDetails: {
    amountPaid: {
      type: Number,
      default: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'bank-transfer', 'check'],
    },
    paymentDate: Date,
    transactionId: String,
  },
  
  // Invoice
  invoice: {
    invoiceNumber: String,
    generatedAt: Date,
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  
  // Timeline tracking
  timeline: [{
    status: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
    notes: String,
  }],
  
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update timestamp on save
orderSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate final price
orderSchema.methods.calculateFinalPrice = function() {
  let total = this.initialPrice;
  
  // Add additional work costs
  if (this.workDetails.additionalWork && this.workDetails.additionalWork.length > 0) {
    const additionalTotal = this.workDetails.additionalWork.reduce((sum, work) => sum + (work.cost || 0), 0);
    total += additionalTotal;
  }
  
  // Add labor and materials
  total += this.workDetails.laborCost || 0;
  total += this.workDetails.materialsCost || 0;
  
  this.finalPrice = total;
  return total;
};

const Order = mongoose.model('Order', orderSchema);

export default Order;
