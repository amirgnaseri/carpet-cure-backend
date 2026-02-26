import Order from '../models/Order.js';
import User from '../models/User.js';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

// @desc    Update order with work details
// @route   PUT /api/admin/orders/:id/work-details
// @access  Private (Admin/Secretary with permission)
export const updateWorkDetails = async (req, res) => {
  try {
    const { workDone, workNeeded, additionalWork, laborCost, materialsCost, notes } = req.body;
    
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Update work details
    order.workDetails = {
      workDone: workDone || order.workDetails.workDone,
      workNeeded: workNeeded || order.workDetails.workNeeded,
      additionalWork: additionalWork || order.workDetails.additionalWork,
      laborCost: laborCost || order.workDetails.laborCost,
      materialsCost: materialsCost || order.workDetails.materialsCost,
      notes: notes || order.workDetails.notes,
    };
    
    // Recalculate final price
    order.calculateFinalPrice();
    
    // Add to timeline
    order.timeline.push({
      status: 'work-details-updated',
      updatedBy: req.user._id,
      notes: 'Work details and costs updated',
    });
    
    await order.save();
    
    const populatedOrder = await Order.findById(order._id)
      .populate('client', 'name email phone')
      .populate('carpet');
    
    res.json({
      success: true,
      order: populatedOrder,
    });
  } catch (error) {
    console.error('Update work details error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update order status
// @route   PUT /api/admin/orders/:id/status
// @access  Private (Admin/Secretary with permission)
export const updateOrderStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    order.status = status;
    
    // Add to timeline
    order.timeline.push({
      status,
      updatedBy: req.user._id,
      notes: notes || `Status changed to ${status}`,
    });
    
    await order.save();
    
    const populatedOrder = await Order.findById(order._id)
      .populate('client', 'name email phone')
      .populate('carpet');
    
    res.json({
      success: true,
      order: populatedOrder,
    });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Record payment
// @route   PUT /api/admin/orders/:id/payment
// @access  Private (Admin/Secretary with permission)
export const recordPayment = async (req, res) => {
  try {
    const { amountPaid, paymentMethod, transactionId } = req.body;
    
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Update payment details
    order.paymentDetails = {
      amountPaid: (order.paymentDetails.amountPaid || 0) + parseFloat(amountPaid),
      paymentMethod,
      paymentDate: new Date(),
      transactionId,
    };
    
    // Update payment status
    const totalPaid = order.paymentDetails.amountPaid;
    const finalPrice = order.finalPrice || order.initialPrice;
    
    if (totalPaid >= finalPrice) {
      order.paymentStatus = 'paid';
    } else if (totalPaid > 0) {
      order.paymentStatus = 'partial';
    }
    
    // Add to timeline
    order.timeline.push({
      status: 'payment-received',
      updatedBy: req.user._id,
      notes: `Payment of $${amountPaid} received via ${paymentMethod}`,
    });
    
    await order.save();
    
    const populatedOrder = await Order.findById(order._id)
      .populate('client', 'name email phone')
      .populate('carpet');
    
    res.json({
      success: true,
      order: populatedOrder,
    });
  } catch (error) {
    console.error('Record payment error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Generate invoice
// @route   POST /api/admin/orders/:id/invoice
// @access  Private (Admin/Secretary with permission)
export const generateInvoice = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('client', 'name email phone address')
      .populate('carpet');
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Generate invoice number if not exists
    if (!order.invoice.invoiceNumber) {
      const invoiceNumber = `INV-${Date.now()}-${order.orderNumber}`;
      order.invoice = {
        invoiceNumber,
        generatedAt: new Date(),
        generatedBy: req.user._id,
      };
      await order.save();
    }
    
    // Create PDF invoice
    const doc = new PDFDocument({ margin: 50 });
    const invoicePath = path.join(process.cwd(), 'invoices', `${order.invoice.invoiceNumber}.pdf`);
    
    // Create invoices directory if it doesn't exist
    if (!fs.existsSync(path.join(process.cwd(), 'invoices'))) {
      fs.mkdirSync(path.join(process.cwd(), 'invoices'), { recursive: true });
    }
    
    const writeStream = fs.createWriteStream(invoicePath);
    doc.pipe(writeStream);
    
    // Header
    doc.fontSize(25).text('CARPET CURE', { align: 'center' });
    doc.fontSize(10).text('Professional Carpet Cleaning Services', { align: 'center' });
    doc.moveDown();
    
    // Invoice details
    doc.fontSize(20).text('INVOICE', { align: 'center' });
    doc.fontSize(10);
    doc.moveDown();
    
    doc.text(`Invoice Number: ${order.invoice.invoiceNumber}`);
    doc.text(`Order Number: ${order.orderNumber}`);
    doc.text(`Date: ${new Date(order.invoice.generatedAt).toLocaleDateString()}`);
    doc.moveDown();
    
    // Bill To
    doc.fontSize(12).text('BILL TO:', { underline: true });
    doc.fontSize(10);
    doc.text(order.client.name);
    doc.text(order.client.email);
    doc.text(order.client.phone);
    doc.text(order.client.address);
    doc.moveDown(2);
    
    // Service Details
    doc.fontSize(12).text('SERVICE DETAILS:', { underline: true });
    doc.fontSize(10);
    doc.moveDown();
    
    // Table header
    const tableTop = doc.y;
    doc.text('Description', 50, tableTop);
    doc.text('Amount', 400, tableTop, { width: 100, align: 'right' });
    doc.moveDown();
    
    // Line
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();
    
    // Service line
    doc.text(`${order.serviceType.toUpperCase()} Cleaning - ${order.carpet.name}`, 50);
    doc.text(`$${order.initialPrice.toFixed(2)}`, 400, doc.y - 15, { width: 100, align: 'right' });
    doc.moveDown();
    
    // Additional work
    if (order.workDetails.additionalWork && order.workDetails.additionalWork.length > 0) {
      order.workDetails.additionalWork.forEach(work => {
        doc.text(work.description, 50);
        doc.text(`$${work.cost.toFixed(2)}`, 400, doc.y - 15, { width: 100, align: 'right' });
        doc.moveDown();
      });
    }
    
    // Labor
    if (order.workDetails.laborCost > 0) {
      doc.text('Labor', 50);
      doc.text(`$${order.workDetails.laborCost.toFixed(2)}`, 400, doc.y - 15, { width: 100, align: 'right' });
      doc.moveDown();
    }
    
    // Materials
    if (order.workDetails.materialsCost > 0) {
      doc.text('Materials', 50);
      doc.text(`$${order.workDetails.materialsCost.toFixed(2)}`, 400, doc.y - 15, { width: 100, align: 'right' });
      doc.moveDown();
    }
    
    // Line
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();
    
    // Total
    const finalPrice = order.finalPrice || order.initialPrice;
    doc.fontSize(12).text('TOTAL', 50, doc.y, { bold: true });
    doc.text(`$${finalPrice.toFixed(2)}`, 400, doc.y - 15, { width: 100, align: 'right', bold: true });
    doc.moveDown(2);
    
    // Payment info
    if (order.paymentStatus === 'paid') {
      doc.fontSize(10).fillColor('green').text('PAID IN FULL', { align: 'center' });
      doc.fillColor('black');
    } else if (order.paymentStatus === 'partial') {
      const remaining = finalPrice - order.paymentDetails.amountPaid;
      doc.text(`Amount Paid: $${order.paymentDetails.amountPaid.toFixed(2)}`);
      doc.fillColor('red').text(`Amount Due: $${remaining.toFixed(2)}`, { bold: true });
      doc.fillColor('black');
    } else {
      doc.fillColor('red').text(`Amount Due: $${finalPrice.toFixed(2)}`, { align: 'center', bold: true });
      doc.fillColor('black');
    }
    
    // Footer
    doc.moveDown(3);
    doc.fontSize(8).text('Thank you for your business!', { align: 'center' });
    doc.text('Carpet Cure - Professional Carpet Cleaning', { align: 'center' });
    
    doc.end();
    
    // Wait for PDF to be written
    writeStream.on('finish', () => {
      res.json({
        success: true,
        invoice: {
          invoiceNumber: order.invoice.invoiceNumber,
          downloadUrl: `/api/admin/invoices/${order.invoice.invoiceNumber}`,
        },
      });
    });
    
  } catch (error) {
    console.error('Generate invoice error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Download invoice
// @route   GET /api/admin/invoices/:invoiceNumber
// @access  Private
export const downloadInvoice = async (req, res) => {
  try {
    const invoicePath = path.join(process.cwd(), 'invoices', `${req.params.invoiceNumber}.pdf`);
    
    if (!fs.existsSync(invoicePath)) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    res.download(invoicePath);
  } catch (error) {
    console.error('Download invoice error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all orders with filters
// @route   GET /api/admin/orders
// @access  Private (Admin/Secretary with permission)
export const getAllOrders = async (req, res) => {
  try {
    const { status, paymentStatus, dateFrom, dateTo } = req.query;
    
    let query = {};
    
    if (status) query.status = status;
    if (paymentStatus) query.paymentStatus = paymentStatus;
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }
    
    const orders = await Order.find(query)
      .populate('client', 'name email phone')
      .populate('carpet')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single order details
// @route   GET /api/admin/orders/:id
// @access  Private (Admin/Secretary with permission)
export const getOrderDetails = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('client', 'name email phone address')
      .populate('carpet')
      .populate('timeline.updatedBy', 'name');
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    res.json({
      success: true,
      order,
    });
  } catch (error) {
    console.error('Get order details error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Create secretary user
// @route   POST /api/admin/users/secretary
// @access  Private (Admin only)
export const createSecretary = async (req, res) => {
  try {
    const { name, email, phone, address, password, permissions } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    
    const secretary = await User.create({
      name,
      email,
      phone,
      address,
      password,
      role: 'secretary',
      permissions: permissions || {
        canViewOrders: true,
        canEditOrders: true,
        canUpdateStatus: true,
        canViewCustomers: true,
        canGenerateInvoices: true,
        canViewFinancials: false,
        canManageUsers: false,
      },
    });
    
    res.status(201).json({
      success: true,
      user: {
        id: secretary._id,
        name: secretary.name,
        email: secretary.email,
        role: secretary.role,
        permissions: secretary.permissions,
      },
    });
  } catch (error) {
    console.error('Create secretary error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update secretary permissions
// @route   PUT /api/admin/users/:id/permissions
// @access  Private (Admin only)
export const updatePermissions = async (req, res) => {
  try {
    const { permissions } = req.body;
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (user.role !== 'secretary') {
      return res.status(400).json({ message: 'Can only update permissions for secretary users' });
    }
    
    user.permissions = { ...user.permissions, ...permissions };
    await user.save();
    
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: user.permissions,
      },
    });
  } catch (error) {
    console.error('Update permissions error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all customers
// @route   GET /api/admin/customers
// @access  Private (Admin/Secretary with permission)
export const getAllCustomers = async (req, res) => {
  try {
    const customers = await User.find({ role: 'client' })
      .select('-password')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      customers,
    });
  } catch (error) {
    console.error('Get all customers error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/admin/stats
// @access  Private (Admin/Secretary with permission)
export const getDashboardStats = async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const activeOrders = await Order.countDocuments({ 
      status: { $in: ['pending', 'picked-up', 'in-progress'] } 
    });
    const completedOrders = await Order.countDocuments({ status: 'completed' });
    const totalCustomers = await User.countDocuments({ role: 'client' });
    
    // Calculate revenue
    const paidOrders = await Order.find({ paymentStatus: 'paid' });
    const totalRevenue = paidOrders.reduce((sum, order) => sum + (order.finalPrice || order.initialPrice), 0);
    
    const pendingPayments = await Order.find({ 
      paymentStatus: { $in: ['pending', 'partial'] } 
    });
    const pendingRevenue = pendingPayments.reduce((sum, order) => {
      const price = order.finalPrice || order.initialPrice;
      const paid = order.paymentDetails?.amountPaid || 0;
      return sum + (price - paid);
    }, 0);
    
    res.json({
      success: true,
      stats: {
        totalOrders,
        activeOrders,
        completedOrders,
        totalCustomers,
        totalRevenue,
        pendingRevenue,
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all secretaries
// @route   GET /api/admin/secretaries
// @access  Private (Admin only)
export const getAllSecretaries = async (req, res) => {
  try {
    const secretaries = await User.find({ role: 'secretary' })
      .select('-password')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      secretaries,
    });
  } catch (error) {
    console.error('Get all secretaries error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export default {
  updateWorkDetails,
  updateOrderStatus,
  recordPayment,
  generateInvoice,
  downloadInvoice,
  getAllOrders,
  getOrderDetails,
  createSecretary,
  updatePermissions,
  getAllCustomers,
  getDashboardStats,
  getAllSecretaries,
};