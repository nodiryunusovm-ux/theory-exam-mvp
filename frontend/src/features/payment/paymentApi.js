import axiosInstance from '../../services/axiosInstance';

export const getPaymentInfoApi = async () => {
  const { data } = await axiosInstance.get('/payment/info');
  return data.data;
};

export const paymeCheckoutApi = async () => {
  const { data } = await axiosInstance.post('/payment/payme/checkout');
  return data.data; // { url, orderId }
};

export const clickCheckoutApi = async () => {
  const { data } = await axiosInstance.post('/payment/click/checkout');
  return data.data; // { url, orderId }
};
