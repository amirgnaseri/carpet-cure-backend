import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    required: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  carpet: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Carpet',
    required: true
  },
  type: {
    type: String,
    enum: ['pickup', 'delivery'],
    required: true
  },
  service: {
    type: String,
    enum: ['basic', 'deep', 'premium'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'picked-up', 'in-cleaning', 'ready', 'delivered', 'cancelled'],
    default: 'pending'
  },
  location: {
    latitude: Number,
    longitude: Number,
    address: { type: String, required: true }
  },
  scheduledDate: {
    type: Date,
    required: true
  },
  completedDate: Date,
  price: {
    type: Number,
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'whish_money'],
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending'
  },
  notes: String
}, {
  timestamps: true
});

orderSchema.pre('save', async function(next) {
  if (!this.orderNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Order').countDocuments();
    this.orderNumber = `CC-${year}-${String(count + 1).padStart(3, '0')}`;
  }
  next();
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
