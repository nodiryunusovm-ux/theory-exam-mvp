import axiosInstance from '../../services/axiosInstance';

export const getMyReferralCodeApi = async () => {
  const { data } = await axiosInstance.get('/referral/my-code');
  return data.data.referralCode;
};

export const getReferralStatsApi = async () => {
  const { data } = await axiosInstance.get('/referral/stats');
  return data.data;
};
