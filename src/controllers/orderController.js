import Order from '../models/Order.js';
import Carpet from '../models/Carpet.js';

export const createOrder = async (req, res) => {
  try {
    const { carpet, type, service, location, scheduledDate, price, paymentMethod, notes } = req.body;

    const carpetDoc = await Carpet.findById(carpet);
    
    if (!carpetDoc) {
      return res.status(404).json({ message: 'Carpet not found' });
    }

    if (carpetDoc.client.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const order = await Order.create({
      client: req.user.id,
      carpet,
      type,
      service,
      location,
      scheduledDate,
      price,
      paymentMethod,
      notes
    });

    await order.populate('carpet');
    await order.populate('client', 'name email phone');

    res.status(201).json({
      success: true,
      order
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ client: req.user.id })
      .populate('carpet')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('carpet')
      .populate('client', 'name email phone address');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.client._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({
      success: true,
      order
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.client.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({ message: 'Cannot cancel order at this stage' });
    }

    order.status = 'cancelled';
    await order.save();

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      order
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
