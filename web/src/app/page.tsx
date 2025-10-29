import { Footer } from "@/components/footer";
import { Navigation } from "@/components/navigation";
import { CallToAction } from "@/components/sections/call-to-action";
import { FeatureHighlights } from "@/components/sections/feature-highlights";
import { HeroSection } from "@/components/sections/hero";
import { LiveDemoSection } from "@/components/sections/live-demo";
import { IntegrationsSection } from "@/components/sections/integrations";
import { PlannerWorkflow } from "@/components/sections/planner-workflow";
import { VoiceAssistantSection } from "@/components/sections/voice-assistant";

export default function Home() {
  return (
    <div className="bg-gradient-to-b from-white via-indigo-50/20 to-white text-slate-900">
      <Navigation />
      <main>
        <HeroSection />
        <FeatureHighlights />
        <PlannerWorkflow />
        <VoiceAssistantSection />
  <LiveDemoSection />
        <IntegrationsSection />
        <CallToAction />
      </main>
      <Footer />
    </div>
  );
}
