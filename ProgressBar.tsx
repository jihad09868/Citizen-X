import React, { useEffect, useState } from 'react';

export default function ProgressBar({ isVisible = true }: { isVisible?: boolean }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isVisible) {
       setTimeout(() => setProgress(0), 300);
       return;
    }

    setProgress(20);
    const t1 = setTimeout(() => setProgress(55), 200);
    const t2 = setTimeout(() => setProgress(80), 600);
    const t3 = setTimeout(() => setProgress(90), 1200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isVisible]);

  if (!isVisible && progress === 0) return null;

  return (
    <div className="fixed top-0 left-0 w-full h-[5px] bg-transparent z-[9999] overflow-hidden">
      <div 
        className="h-full bg-[#C0C0C0] transition-all ease-out"
        style={{ 
           width: `${!isVisible ? 100 : progress}%`,
           transitionDuration: !isVisible ? "0.2s" : "0.5s",
           opacity: Math.max(progress > 0 ? 1 : 0, 0)
        }}
      ></div>
    </div>
  );
}
