import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HelpCircle } from 'lucide-react';

interface TermExplainerProps {
  term: string;
  explanation: string;
}

export function TermExplainer({ term, explanation }: TermExplainerProps) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex flex-wrap items-center align-middle">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Explain ${term}`}
        className="inline-flex items-center gap-1 text-[#0284C7] dark:text-[#4CC9F0] hover:opacity-80 underline decoration-dotted underline-offset-4 text-xs font-medium ml-1 focus:outline-none focus:ring-2 focus:ring-[#0284C7] rounded transition-opacity"
      >
        <HelpCircle className="w-3.5 h-3.5" />
        <span>What is {term}?</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.span
            role="note"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="mt-1.5 block sm:inline-block sm:ml-2 px-3 py-1.5 rounded-xl bg-subcard border border-[#0284C7]/35 text-xs text-ink max-w-xs shadow-md"
          >
            {explanation}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
