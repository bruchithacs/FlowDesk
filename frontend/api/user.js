// user.js
import { request } from './client';
import AsyncStorage from '@react-native-async-storage/async-storage';

async function getProfile() {
  const token = await AsyncStorage.getItem('token');
  if (!token) throw new Error("No token found");
  
  return request('/user', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

async function updateProfile(payload) {
  const token = await AsyncStorage.getItem('token');
  if (!token) throw new Error("No token found");

  return request('/user', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

export const userApi = {
  getProfile,
  updateProfile,
};