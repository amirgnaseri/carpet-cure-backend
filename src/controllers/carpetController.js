import Carpet from '../models/Carpet.js';

export const addCarpet = async (req, res) => {
  try {
    const { name, size, color, material, condition, notes, images } = req.body;

    const carpet = await Carpet.create({
      client: req.user.id,
      name,
      size,
      color,
      material,
      condition,
      notes,
      images: images || []
    });

    res.status(201).json({
      success: true,
      carpet
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyCarpets = async (req, res) => {
  try {
    const carpets = await Carpet.find({ client: req.user.id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: carpets.length,
      carpets
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getCarpet = async (req, res) => {
  try {
    const carpet = await Carpet.findById(req.params.id);

    if (!carpet) {
      return res.status(404).json({ message: 'Carpet not found' });
    }

    if (carpet.client.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({
      success: true,
      carpet
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateCarpet = async (req, res) => {
  try {
    let carpet = await Carpet.findById(req.params.id);

    if (!carpet) {
      return res.status(404).json({ message: 'Carpet not found' });
    }

    if (carpet.client.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    carpet = await Carpet.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.json({
      success: true,
      carpet
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteCarpet = async (req, res) => {
  try {
    const carpet = await Carpet.findById(req.params.id);

    if (!carpet) {
      return res.status(404).json({ message: 'Carpet not found' });
    }

    if (carpet.client.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await carpet.deleteOne();

    res.json({
      success: true,
      message: 'Carpet deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
