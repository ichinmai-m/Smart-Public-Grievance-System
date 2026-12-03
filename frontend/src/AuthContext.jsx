import { useState } from 'react';
import { AuthContext } from './authContext';
import axios from 'axios';



export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const name = localStorage.getItem('name');
    const id = localStorage.getItem('id');

    if (token && role) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      return { token, role, name, id };
    }

    return null;
  });

  const login = async (email, password) => {
    const res = await axios.post('http://localhost:5000/api/auth/login', {
      email,
      password
    });

    const { token, role, name, id } = res.data;

    localStorage.setItem('token', token);
    localStorage.setItem('role', role);
    localStorage.setItem('name', name);
    localStorage.setItem('id', id);

    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser({ token, role, name, id });

    return role;
  };

  const register = async (name, email, password, role) => {
    await axios.post('http://localhost:5000/api/auth/register', {
      name,
      email,
      password,
      role
    });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('name');
    localStorage.removeItem('id');

    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
