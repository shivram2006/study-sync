const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  getVaultItems,
  uploadVaultItems,
  deleteVaultItem
} = require('../controllers/vaultController');

const router = express.Router();

const vaultUploadDir = path.join(__dirname, '..', 'uploads', 'vault');
if (!fs.existsSync(vaultUploadDir)) {
  fs.mkdirSync(vaultUploadDir, { recursive: true });
}

const MIME_EXTENSION_MAP = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-matroska': '.mkv'
};

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, vaultUploadDir);
  },
  filename: function (req, file, cb) {
    let ext = path.extname(file.originalname).toLowerCase();
    if (!ext || ext === '.blob') {
      const mimeBase = (file.mimetype || '').split(';')[0].toLowerCase();
      ext = MIME_EXTENSION_MAP[mimeBase] || (mimeBase.startsWith('video/') ? '.mp4' : '.jpg');
    }
    const cleanBase =
      path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9-_]/g, '_')
        .slice(0, 40) || 'vault_media';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${cleanBase}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const mime = (file.mimetype || '').toLowerCase();
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  const allowedExt = /jpeg|jpg|png|webp|gif|heic|heif|bmp|svg|mp4|webm|mov|avi|mkv|3gp|m4v/;

  if (mime.startsWith('image/') || mime.startsWith('video/') || allowedExt.test(ext)) {
    return cb(null, true);
  }

  cb(new Error('Only photo and video files are allowed in the vault.'));
};

const vaultUpload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50 MB per file
  },
  fileFilter
});

router.get('/', getVaultItems);
router.post('/', vaultUpload.array('files', 10), uploadVaultItems);
router.delete('/:id', deleteVaultItem);

module.exports = router;
