import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import './create.css';

interface ConfirmationModalProps {
  isOpen: boolean;
  onContinue: () => void;
  onStop: () => void;
}

export default function ConfirmationModal({ isOpen, onContinue, onStop }: ConfirmationModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-[#333333]/50 flex items-center justify-center z-[100]"
          onClick={onContinue}
        >
          <motion.div 
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="bg-[#1F1F1F] w-[300px] h-[130px] shadow-xl flex flex-col p-4 box-border border-none pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-[13px] font-normal text-[#C0C0C0] truncate">Do you want to stop creating your account?</h2>
            <p className="text-[11px] font-normal text-[#C0C0C0] mt-1 leading-snug">If you stop now, you'll lose any progress that you've made.</p>
            
            <div className="flex flex-row justify-between items-center mt-auto w-full">
              <button 
                onClick={onContinue} 
                className="bg-transparent border-none outline-none text-red-500 text-[8.5px] font-normal hover:opacity-80 transition cursor-pointer p-0"
              >
                CONTINUE CREATING ACCOUNT
              </button>
              <button 
                onClick={onStop} 
                className="bg-transparent border-none outline-none text-[#C0C0C0] text-[8.5px] font-normal hover:opacity-80 transition cursor-pointer p-0"
              >
                STOP CREATING ACCOUNT
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
