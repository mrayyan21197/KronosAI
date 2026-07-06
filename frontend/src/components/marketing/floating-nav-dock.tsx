"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Cpu,
  Database,
  Layers,
  Server,
  Workflow,
} from "lucide-react";
import { springEntrance } from "./motion-config";

const STATUS_ICONS = [
  { icon: Server, label: "Express runtime" },
  { icon: Database, label: "Redis queue partitions" },
  { icon: Workflow, label: "BullMQ workers" },
  { icon: Layers, label: "Vector embeddings" },
  { icon: Cpu, label: "OpenRouter orchestration" },
] as const;

export function FloatingNavDock() {
  return (
    <motion.nav
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springEntrance}
      className="glass fixed top-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-2 py-2 shadow-floating"
    >
      <Link
        href="/login"
        className="font-heading px-3 text-sm font-bold tracking-wider text-[#0a0a0a]"
      >
        KRONOS AI
      </Link>

      <div className="hidden items-center gap-1 sm:flex">
        {STATUS_ICONS.map(({ icon: Icon, label }) => (
          <Link key={label} href="/login" aria-label={label}>
            <motion.span
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.95 }}
              className="flex size-11 items-center justify-center rounded-full text-[#0a0a0a] transition-colors hover:bg-white/50"
            >
              <Icon size={20} strokeWidth={1.75} />
            </motion.span>
          </Link>
        ))}
      </div>

      <Link
        href="/login"
        className="rounded-full bg-[#0a0a0a] px-4 py-2 text-xs font-medium tracking-wider text-[#fafaf8] uppercase transition-opacity hover:opacity-90"
      >
        Enter Platform
      </Link>
    </motion.nav>
  );
}
