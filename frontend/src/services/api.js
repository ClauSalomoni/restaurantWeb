import axios from 'axios';

const api_url = import.meta.env.VITE_API_URL


export const api = axios.create({
  baseURL: api_url,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('@Restaurante:token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Se o backend responder 401 (token expirado ou inválido) e o usuário estava logado,
// faz logout automático para o Header não continuar mostrando ele como logado.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const estavaLogado = localStorage.getItem('@Restaurante:token');

    if (error.response?.status === 401 && estavaLogado) {
      localStorage.removeItem('@Restaurante:token');
      localStorage.removeItem('@Restaurante:user');
      window.dispatchEvent(new Event('auth-change')); // atualiza o Header na hora
      alert('Sua sessão expirou. Faça login novamente.');
    }

    return Promise.reject(error);
  }
);