import express from 'express';
import { 
  addCarpet, 
  getMyCarpets, 
  getCarpet, 
  updateCarpet, 
  deleteCarpet 
} from '../controllers/carpetController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, addCarpet);
router.get('/', protect, getMyCarpets);
router.get('/:id', protect, getCarpet);
router.put('/:id', protect, updateCarpet);
router.delete('/:id', protect, deleteCarpet);

export default router;
