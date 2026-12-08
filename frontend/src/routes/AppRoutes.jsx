import { Routes, Route } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import RegisterPage from '../pages/RegisterPage';
import LoginPage from '../pages/LoginPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import DashboardPage from '../pages/DashboardPage';
import TopicsPage from '../pages/TopicsPage';
import TopicDetailPage from '../pages/TopicDetailPage';
import QuizPage from '../pages/QuizPage';
import QuizResultsPage from '../pages/QuizResultsPage';
import BattlesPage from '../pages/BattlesPage';
import JoinBattlePage from '../pages/JoinBattlePage';
import BattleQuizPage from '../pages/BattleQuizPage';
import BattleResultsPage from '../pages/BattleResultsPage';
import PricingPage from '../pages/PricingPage';
import ExamPage from '../pages/ExamPage';
import ExamResultsPage from '../pages/ExamResultsPage';
import PaymentSuccessPage from '../pages/PaymentSuccessPage';
import ReferralPage from '../pages/ReferralPage';
import AdminPage from '../pages/AdminPage';
import NotFoundPage from '../pages/NotFoundPage';
import DemoPage from '../pages/DemoPage';
import TelegramCallbackPage from '../pages/TelegramCallbackPage';
import TelegramMiniAppPage from '../pages/TelegramMiniAppPage';
import ProtectedRoute from './ProtectedRoute';
import AdminRoute from './AdminRoute';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
<Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/demo" element={<DemoPage />} />
      <Route path="/auth/telegram" element={<TelegramCallbackPage />} />
      <Route path="/tg" element={<TelegramMiniAppPage />} />
      <Route path="/payment/success" element={<PaymentSuccessPage />} />

      {/* Protected */}
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/topics" element={<ProtectedRoute><TopicsPage /></ProtectedRoute>} />
      <Route path="/topics/:id" element={<ProtectedRoute><TopicDetailPage /></ProtectedRoute>} />
      <Route path="/quiz/:attemptId" element={<ProtectedRoute><QuizPage /></ProtectedRoute>} />
      <Route path="/quiz/:attemptId/results" element={<ProtectedRoute><QuizResultsPage /></ProtectedRoute>} />

      {/* Battles */}
      <Route path="/battles" element={<ProtectedRoute><BattlesPage /></ProtectedRoute>} />
      <Route path="/battles/join/:code" element={<ProtectedRoute><JoinBattlePage /></ProtectedRoute>} />
      <Route path="/battles/:battleId/quiz" element={<ProtectedRoute><BattleQuizPage /></ProtectedRoute>} />
      <Route path="/battles/:battleId/results" element={<ProtectedRoute><BattleResultsPage /></ProtectedRoute>} />

      {/* Exam simulator — Premium only (enforced on backend) */}
      <Route path="/exam" element={<ProtectedRoute><ExamPage /></ProtectedRoute>} />
      <Route path="/exam/:attemptId/results" element={<ProtectedRoute><ExamResultsPage /></ProtectedRoute>} />
      <Route path="/referral" element={<ProtectedRoute><ReferralPage /></ProtectedRoute>} />

      {/* Admin */}
      <Route path="/admin" element={<AdminRoute><AdminPage /></AdminRoute>} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
