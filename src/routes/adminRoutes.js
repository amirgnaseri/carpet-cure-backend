import express from 'express';
import { 
  getAllOrders, 
  updateOrderStatus, 
  getStats, 
  getAllCustomers 
} from '../controllers/adminController.js';
import { protect } from '../middleware/auth.js';
import { adminOnly } from '../middleware/adminAuth.js';

const router = express.Router();

router.get('/orders', protect, adminOnly, getAllOrders);
router.put('/orders/:id', protect, adminOnly, updateOrderStatus);
router.get('/stats', protect, adminOnly, getStats);
router.get('/customers', protect, adminOnly, getAllCustomers);

export default router;
