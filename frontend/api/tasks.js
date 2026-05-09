import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://rico-uncoordinated-kirsten.ngrok-free.dev/api';

const getAuthHeader = async () => {
  const token = await AsyncStorage.getItem('token');
  return { headers: { 'x-auth-token': token } };
};

const mapTask = (task) => ({
  ...task,
  id: task._id, 
});

export const tasksApi = {
  getTasks: async () => {
    const header = await getAuthHeader();
    const res = await axios.get(`${BASE_URL}/tasks`, header);
    return Array.isArray(res.data) ? res.data.map(mapTask) : [];
  },

  // FIX: Added missing function to prevent "is not a function" error
  getArchivedTasks: async () => {
    const header = await getAuthHeader();
    try {
      const res = await axios.get(`${BASE_URL}/tasks/archived`, header);
      return Array.isArray(res.data) ? res.data.map(mapTask) : [];
    } catch (error) {
      console.warn("Archived route error:", error.message);
      return [];
    }
  },

  logFocusSession: async (taskTitle, durationSeconds) => {
    const header = await getAuthHeader();
    const payload = { taskTitle: taskTitle || "General Focus", durationSeconds };
    try {
      const res = await axios.post(`${BASE_URL}/focus`, payload, header);
      return res.data;
    } catch (error) {
      console.error("POST /api/focus failed:", error.response?.status);
      throw error;
    }
  },

  getFocusStats: async () => {
    const header = await getAuthHeader();
    try {
      const res = await axios.get(`${BASE_URL}/focus/stats`, header);
      return res.data; 
    } catch (error) {
      return { totalSecondsToday: 0, sessionCount: 0 };
    }
  },

  updateTask: async (id, updates) => {
    const header = await getAuthHeader();
    const res = await axios.patch(`${BASE_URL}/tasks/${id}`, updates, header);
    return mapTask(res.data);
  },

  create: async (taskData) => {
    const header = await getAuthHeader();
    const res = await axios.post(`${BASE_URL}/tasks`, taskData, header);
    return mapTask(res.data);
  },

  deleteTask: async (id) => {
    const header = await getAuthHeader();
    const res = await axios.delete(`${BASE_URL}/tasks/${id}`, header);
    return res.data;
  }
};