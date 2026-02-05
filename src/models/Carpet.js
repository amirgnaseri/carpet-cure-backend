import mongoose from 'mongoose';

const carpetSchema = new mongoose.Schema({
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Please add a carpet name'],
    trim: true
  },
  images: [{ type: String }],
  size: {
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    unit: { type: String, enum: ['m', 'cm', 'ft'], default: 'm' }
  },
  color: String,
  material: String,
  condition: String,
  notes: String,
  currentStatus: {
    type: String,
    enum: ['with-client', 'in-cleaning', 'ready', 'delivered'],
    default: 'with-client'
  }
}, {
  timestamps: true
});

const Carpet = mongoose.model('Carpet', carpetSchema);
export default Carpet;
