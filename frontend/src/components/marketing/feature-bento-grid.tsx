"use client";

import { motion } from "framer-motion";
import { Brain, FileInput, Sparkles } from "lucide-react";
import { springEntrance } from "./motion-config";

const FEATURES = [
  {
    number: "01",
    title: "Asynchronous Ingestion",
    body: "Incoming applicant files hit dedicated webhook parsing endpoints via Resend, routing raw multi-page PDF binaries instantly into localized RAM buffers and isolated Redis queue partitions.",
    icon: FileInput,
  },
  {
    number: "02",
    title: "Semantic Vector Alignment",
    body: "Eliminates fragile keyword filters and broken regex checks. Translates resume structures and active Job Descriptions into high-dimensional vector embeddings, calculating mathematical cosine similarity to map candidates onto active positions under 50ms.",
    icon: Sparkles,
  },
  {
    number: "03",
    title: "Multi-Model Evaluation",
    body: "Orchestrates OpenRouter free-tier arrays with active fallback logic. Conducts strict JSON-schema candidate assessments, parsing domain experience and structural discrepancies while executing automated PII scrubbing protocols.",
    icon: Brain,
  },
] as const;

export function FeatureBentoGrid() {
  return (
    <section className="bg-white px-6 py-24 md:px-12 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={springEntrance}
          className="mb-14 max-w-2xl"
        >
          <p className="text-xs font-medium tracking-[0.25em] text-[#737373] uppercase">
            Execution Pipeline
          </p>
          <h2 className="font-heading mt-4 text-4xl leading-[0.92] font-extrabold tracking-tight text-[#0a0a0a] md:text-5xl">
            Decoupled worker architecture
          </h2>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <motion.article
              key={feature.number}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ ...springEntrance, delay: index * 0.1 }}
              className="group shadow-floating rounded-[40px] border border-neutral-100 bg-white p-8"
            >
              <div className="mb-6 flex items-center gap-4">
                <div className="group-hover:scale-110 flex size-16 items-center justify-center rounded-[20px] bg-[#f5f5f0] text-[#0a0a0a] transition-transform duration-300">
                  <feature.icon size={28} strokeWidth={1.75} />
                </div>
                <span className="text-xs font-medium tracking-wider text-[#737373] uppercase">
                  Panel {feature.number}
                </span>
              </div>
              <h3 className="font-heading text-2xl leading-tight font-bold text-[#0a0a0a]">
                {feature.title}
              </h3>
              <p className="mt-4 text-base leading-relaxed text-[#737373]">
                {feature.body}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
