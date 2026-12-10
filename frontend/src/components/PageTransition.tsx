import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface PageTransitionProps {
  children: React.ReactNode;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  children,
  scrollContainerRef,
}) => {
  const { pathname } = useLocation();

  useEffect(() => {
    if (scrollContainerRef?.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, scrollContainerRef]);

  return (
    <div key={pathname} className="animate-page-enter will-change-[opacity,transform]">
      {children}
    </div>
  );
};
