import mongoose from 'mongoose';

const carpetSchema = new mongoose.Schema({
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Please provide a carpet name'],
  },
  size: {
    type: String,
    enum: ['small', 'medium', 'large', 'xlarge'],
    required: [true, 'Please provide a carpet size'],
  },
  color: {
    type: String,
    required: [true, 'Please provide a carpet color'],
  },
  material: {
    type: String,
    required: [true, 'Please provide carpet material'],
  },
  photo: {
    type: String, // Base64 string or URL
    default: null,
  },
  status: {
    type: String,
    enum: ['clean', 'pending', 'in-service'],
    default: 'clean',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Carpet = mongoose.model('Carpet', carpetSchema);

export default Carpet;
