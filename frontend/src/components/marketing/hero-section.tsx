"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { OrganicBlob } from "./organic-blob";
import { floatAnimation, springEntrance } from "./motion-config";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-[#fafaf8] px-6 pt-40 pb-24 md:px-12 lg:px-20">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 40%, rgba(0,0,0,0.03) 0%, transparent 65%)",
        }}
      />

      <motion.div
        animate={floatAnimation}
        className="pointer-events-none absolute -top-24 -left-32"
      >
        <OrganicBlob className="h-[480px] w-[480px] opacity-70" fill="#f0efed" />
      </motion.div>
      <motion.div
        animate={{
          ...floatAnimation,
          transition: { ...floatAnimation.transition, duration: 12 },
        }}
        className="pointer-events-none absolute -right-40 top-20"
      >
        <OrganicBlob
          className="h-[520px] w-[520px] opacity-60"
          fill="#eae9e7"
          path="M39.5,-47.8C51.2,-35.6,60.5,-19.8,63.1,-2.1C65.7,15.6,61.6,34.3,49.2,46.8C36.8,59.3,16.1,65.6,-3.4,67.8C-22.9,70.0,-45.8,68.1,-58.9,54.8C-72.0,41.5,-75.3,16.8,-71.2,-5.8C-67.1,-28.4,-55.6,-48.9,-39.4,-59.2C-23.2,-69.5,-2.3,-69.6,15.8,-64.2C33.9,-58.8,27.8,-60.0,39.5,-47.8Z"
        />
      </motion.div>

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center text-center">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springEntrance, delay: 0.05 }}
          className="mb-6 text-xs font-medium tracking-[0.3em] text-[#737373] uppercase"
        >
          Hiring Intelligence Platform
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springEntrance, delay: 0.1 }}
          className="font-heading text-[clamp(4.5rem,12vw,12rem)] leading-[0.85] font-extrabold tracking-[-0.04em] text-[#0a0a0a]"
        >
          KRONOS AI
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springEntrance, delay: 0.18 }}
          className="mt-10 max-w-2xl text-2xl leading-relaxed text-[#737373]"
        >
          From application to interview in one flow. Kronos AI screens resumes,
          matches candidates to open roles, and moves the right people forward—so
          your team spends less time on admin and more time on decisions.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springEntrance, delay: 0.26 }}
          className="mt-12 flex flex-wrap items-center justify-center gap-4"
        >
          <Link
            href="/login"
            className="rounded-full bg-[#0a0a0a] px-8 py-4 text-sm font-semibold text-[#fafaf8] transition-opacity hover:opacity-90"
          >
            Launch Workspace
          </Link>
          <a
            href="#system-schematics"
            className="rounded-full border border-neutral-200 bg-transparent px-8 py-4 text-sm font-semibold text-[#0a0a0a] transition-colors hover:bg-white/60"
          >
            System Schematics
          </a>
        </motion.div>
      </div>
    </section>
  );
}
