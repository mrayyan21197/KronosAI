"use client";

import { motion } from "framer-motion";
import { springEntrance } from "./motion-config";

const STATS = [
  {
    value: "98.4%",
    label: "Automated Extraction Accuracy",
    description:
      "BullMQ engine processing multi-page PDFs cleanly via transient RAM memory storage.",
  },
  {
    value: "< 50ms",
    label: "Semantic Embedding Alignment",
    description:
      "High-dimensional vector similarity engine mapping resumes onto active positions.",
  },
  {
    value: "0.00s",
    label: "Screening Timeout Overhead",
    description:
      "Dedicated long-lived Express worker runtimes eliminating serverless cold starts.",
  },
] as const;

export function StatsGrid() {
  return (
    <section className="bg-[#fafaf8] px-6 pb-24 md:px-12 lg:px-20">
      <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
        {STATS.map((stat, index) => (
          <motion.article
            key={stat.label}
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ ...springEntrance, delay: index * 0.08 }}
            whileHover={{ scale: 1.02 }}
            className="glass-strong shadow-floating shadow-floating-hover rounded-[32px] p-8"
          >
            <p className="font-heading text-5xl leading-none font-extrabold tracking-tight text-[#0a0a0a] md:text-[3rem]">
              {stat.value}
            </p>
            <p className="mt-4 text-sm font-medium tracking-wider text-[#0a0a0a] uppercase">
              {stat.label}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#737373]">
              {stat.description}
            </p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
