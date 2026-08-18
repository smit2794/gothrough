// import axios from 'axios';

// const api = axios.create({
//   baseURL: 'http://localhost:5001/api',
// });

// api.interceptors.request.use((config) => {
//   const token = localStorage.getItem('gt_token');
//   if (token) {
//     config.headers.Authorization = `Bearer ${token}`;
//   }
//   return config;
// });

// export default api;
import axios from 'axios';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gt_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;