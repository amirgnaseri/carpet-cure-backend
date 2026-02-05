import Order from '../models/Order.js';
import User from '../models/User.js';

export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('client', 'name email phone')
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

export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.status = status;

    if (status === 'delivered') {
      order.completedDate = Date.now();
    }

    await order.save();

    res.json({
      success: true,
      order
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getStats = async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const activeOrders = await Order.countDocuments({ 
      status: { $in: ['pending', 'confirmed', 'picked-up', 'in-cleaning', 'ready'] }
    });
    const totalCustomers = await User.countDocuments({ role: 'client' });
    
    const orders = await Order.find({ paymentStatus: 'paid' });
    const totalRevenue = orders.reduce((sum, order) => sum + order.price, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayOrders = await Order.countDocuments({
      createdAt: { $gte: today }
    });

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekOrders = await Order.find({
      createdAt: { $gte: weekAgo },
      paymentStatus: 'paid'
    });
    const weekRevenue = weekOrders.reduce((sum, order) => sum + order.price, 0);

    res.json({
      success: true,
      stats: {
        totalOrders,
        activeOrders,
        totalRevenue,
        totalCustomers,
        todayOrders,
        weekRevenue
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllCustomers = async (req, res) => {
  try {
    const customers = await User.find({ role: 'client' })
      .select('-password')
      .sort({ createdAt: -1 });

    const customersWithStats = await Promise.all(
      customers.map(async (customer) => {
        const orders = await Order.find({ client: customer._id });
        const totalSpent = orders
          .filter(o => o.paymentStatus === 'paid')
          .reduce((sum, order) => sum + order.price, 0);

        return {
          ...customer.toObject(),
          totalOrders: orders.length,
          totalSpent,
          lastOrder: orders[0]?.createdAt || null
        };
      })
    );

    res.json({
      success: true,
      count: customersWithStats.length,
      customers: customersWithStats
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
