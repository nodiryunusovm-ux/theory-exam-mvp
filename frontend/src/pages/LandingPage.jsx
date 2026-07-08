import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import HeroSection from '../features/landing/HeroSection';
import FeaturesSection from '../features/landing/FeaturesSection';
import HowItWorksSection from '../features/landing/HowItWorksSection';
import GamificationPreview from '../features/landing/GamificationPreview';
import PricingPreview from '../features/landing/PricingPreview';
import FinalCTA from '../features/landing/FinalCTA';

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <GamificationPreview />
        <PricingPreview />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
