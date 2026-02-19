import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../lib/api';

export const loginUser = async (data) => {
  try {
    const response = await api.post('/auth/login', data);
    return response.data;
  } catch (error) {
    console.error("Login Error:", error);
    return { success: false, message: error.response?.data?.message || "Network error or server unreachable" };
  }
};

export const registerUser = async (data) => {
  try {
    const response = await api.post('/auth/register', data);
    return response.data;
  } catch (error) {
    console.error("Register Error:", error);
    return { success: false, message: error.response?.data?.message || "Network error or server unreachable" };
  }
};

export const verifyOtp = async (data) => {
  try {
    const response = await api.post('/auth/verify-otp', data);
    return response.data;
  } catch (_error) {
    console.error("OTP Verification Error:", _error);
    return { success: false, message: _error.response?.data?.message || "Network error or server unreachable" };
  }
};

export const resendOtp = async (data) => {
  try {
    const response = await api.post('/auth/resend-otp', data);
    return response.data;
  } catch (_error) {
    console.error("Resend OTP Error:", _error);
    return { success: false, message: _error.response?.data?.message || "Network error or server unreachable" };
  }
};

export const getUserProfile = async () => {
  try {
    const response = await api.get('/auth/me');
    return response.data;
  } catch (error) {
    console.error("Profile Error:", error);
    return { success: false, message: "Could not fetch profile" };
  }
};

export const saveToken = async (token) => {
  try {
    await AsyncStorage.setItem('userToken', token);
  } catch (e) {
    console.error('Failed to save token', e);
  }
};

export const getToken = async () => {
  try {
    return await AsyncStorage.getItem('userToken');
  } catch (e) {
    console.error('Failed to get token', e);
    return null;
  }
};

export const logoutUser = async () => {
  try {
    await AsyncStorage.removeItem('userToken');
  } catch (e) {
    console.error('Failed to remove token', e);
  }
};
