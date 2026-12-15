import api from './api';

export const vaultService = {
  getItems: async (type) => {
    const params = type && type !== 'all' ? { type } : {};
    const { data } = await api.get('/vault', { params });
    return data.items || [];
  },

  uploadItems: async (files, title = '', onProgress) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });
    if (title.trim()) {
      formData.append('title', title.trim());
    }

    const { data } = await api.post('/vault', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      }
    });

    return data.items || [];
  },

  deleteItem: async (id) => {
    const { data } = await api.delete(`/vault/${id}`);
    return data;
  }
};
