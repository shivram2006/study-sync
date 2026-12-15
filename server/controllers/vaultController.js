const fs = require('fs');
const path = require('path');
const VaultItem = require('../models/VaultItem');

// @route GET /api/vault
exports.getVaultItems = async (req, res) => {
  try {
    const { type } = req.query;
    const filter = {};
    if (type === 'image' || type === 'video') {
      filter.fileType = type;
    }

    const items = await VaultItem.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      items
    });
  } catch (error) {
    console.error('Get vault items error:', error);
    res.status(500).json({ success: false, message: 'Failed to load vault items' });
  }
};

// @route POST /api/vault
exports.uploadVaultItems = async (req, res) => {
  try {
    const files = req.files && req.files.length > 0 ? req.files : req.file ? [req.file] : [];

    if (files.length === 0) {
      return res.status(400).json({ success: false, message: 'No photos or videos provided' });
    }

    const customTitle = (req.body?.title || '').trim();
    const docsToInsert = files.map((file) => {
      const mime = file.mimetype || '';
      const fileType = mime.startsWith('video/') ? 'video' : 'image';
      const fallbackTitle = path.basename(file.originalname, path.extname(file.originalname));

      return {
        title: files.length === 1 && customTitle ? customTitle : fallbackTitle,
        fileUrl: `/uploads/vault/${file.filename}`,
        fileName: file.originalname,
        fileType,
        mimeType: mime,
        fileSize: file.size
      };
    });

    const createdItems = await VaultItem.insertMany(docsToInsert);

    res.status(201).json({
      success: true,
      items: createdItems
    });
  } catch (error) {
    console.error('Upload vault items error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload media to vault' });
  }
};

// @route DELETE /api/vault/:id
exports.deleteVaultItem = async (req, res) => {
  try {
    const item = await VaultItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Media item not found' });
    }

    // Remove file from disk if it exists
    if (item.fileUrl && item.fileUrl.startsWith('/uploads/')) {
      const relativePath = item.fileUrl.replace(/^\/+/, '');
      const fullPath = path.join(__dirname, '..', relativePath);
      fs.unlink(fullPath, (err) => {
        if (err && err.code !== 'ENOENT') {
          console.warn('Could not delete vault file from disk:', err.message);
        }
      });
    }

    await item.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Media deleted from vault'
    });
  } catch (error) {
    console.error('Delete vault item error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete media item' });
  }
};
