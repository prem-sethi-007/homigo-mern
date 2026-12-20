const mongoose = require('mongoose');
const Property = require('../models/Property');
const { validationMessage } = require('../utils/validationMessage');
const User = require('../models/User');

const UPDATABLE_FIELDS = [
  'title',
  'description',
  'type',
  'city',
  'address',
  'rent',
  'bedrooms',
  'furnishing',
  'amenities',
  'images',
  'available',
];

const PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

// "3" -> 3, missing -> fallback, anything else ("0", "1.5", "abc") -> null.
function positiveInt(value, fallback) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

// Copies only the allowed fields. A field sent as null means "clear it":
// it becomes undefined, which Mongoose removes from the document.
function pickAllowed(body) {
  const data = {};
  UPDATABLE_FIELDS.forEach((k) => {
    if (k in body) data[k] = body[k] === null ? undefined : body[k];
  });
  return data;
}

async function createProperty(req, res) {
  try {
    const data = pickAllowed(req.body);
    data.owner = req.user._id;
    const property = await Property.create(data);
    res.status(201).json({ property });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: validationMessage(err) });
    }
    console.error('createProperty error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function getProperties(req, res) {
  try {
    const { city, minRent, maxRent, type } = req.query;
    const query = {};

    const page = positiveInt(req.query.page, 1);
    const size = positiveInt(req.query.limit, PAGE_SIZE);
    if (!page || !size) {
      return res
        .status(400)
        .json({ message: 'page and limit must be positive whole numbers' });
    }
    const limit = Math.min(size, MAX_PAGE_SIZE);

    if (typeof city === 'string' && city.trim()) {
      const safe = city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.city = { $regex: safe, $options: 'i' };
    }

    if (typeof type === 'string' && ['flat', 'room', 'pg'].includes(type)) {
      query.type = type;
    }

    const rent = {};
    if (minRent !== undefined && minRent !== '') {
      const n = Number(minRent);
      if (!Number.isFinite(n) || n < 0) {
        return res
          .status(400)
          .json({ message: 'minRent must be a non-negative number' });
      }
      rent.$gte = n;
    }
    if (maxRent !== undefined && maxRent !== '') {
      const n = Number(maxRent);
      if (!Number.isFinite(n) || n < 0) {
        return res
          .status(400)
          .json({ message: 'maxRent must be a non-negative number' });
      }
      rent.$lte = n;
    }
    if (Object.keys(rent).length) query.rent = rent;

    const [properties, total] = await Promise.all([
      Property.find(query)
        .populate('owner', 'name city')
        // _id breaks ties, so listings saved at the same moment keep one order
        // and none is repeated or skipped between pages.
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Property.countDocuments(query),
    ]);
    res.json({ properties, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('getProperties error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function getPropertyById(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Property not found' });
    }
    // This page is public. The owner's email is only for logged-in users.
    const property = await Property.findById(req.params.id).populate(
      'owner',
      req.user ? 'name email city' : 'name city'
    );
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }
    res.json({ property });
  } catch (err) {
    console.error('getPropertyById error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function updateProperty(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Property not found' });
    }
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }
    if (property.owner.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'Not authorized to modify this property' });
    }

    const updates = pickAllowed(req.body);
    Object.assign(property, updates);
    await property.save();
    res.json({ property });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: validationMessage(err) });
    }
    console.error('updateProperty error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function deleteProperty(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Property not found' });
    }
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }
    if (property.owner.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'Not authorized to delete this property' });
    }
    await property.deleteOne();
    // Remove the deleted listing from every user's favorites too.
    await User.updateMany(
      { favorites: property._id },
      { $pull: { favorites: property._id } }
    );
    res.json({ message: 'Property deleted' });
  } catch (err) {
    console.error('deleteProperty error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function getMyProperties(req, res) {
  try {
    const properties = await Property.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });
    res.json({ properties });
  } catch (err) {
    console.error('getMyProperties error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  createProperty,
  getProperties,
  getPropertyById,
  updateProperty,
  deleteProperty,
  getMyProperties,
};
