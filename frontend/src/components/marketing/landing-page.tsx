"use client";

import { FloatingNavDock } from "./floating-nav-dock";
import { HeroSection } from "./hero-section";
import { StatsGrid } from "./stats-grid";
import { WaveDivider } from "./wave-divider";
import { FeatureBentoGrid } from "./feature-bento-grid";
import { CandidateTimeline } from "./candidate-timeline";

export function LandingPage() {
  return (
    <div className="font-body min-h-screen bg-[#fafaf8] text-[#0a0a0a]">
      <FloatingNavDock />

      <main>
        <HeroSection />
        <StatsGrid />

        <WaveDivider fill="#ffffff" />

        <div id="system-schematics">
          <FeatureBentoGrid />
        </div>

        <WaveDivider fill="#f5f5f0" className="rotate-180" />

        <CandidateTimeline />
      </main>
    </div>
  );
}
