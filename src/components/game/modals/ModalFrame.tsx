"use client";

import { X } from "lucide-react";

interface ModalFrameProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}

export function ModalFrame({
  title,
  subtitle,
  onClose,
  children,
}: ModalFrameProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 px-3 pb-3 pt-9 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop relative flex max-h-[88vh] w-[92vw] max-w-[1440px] flex-col lg:w-[82vw] xl:w-[76vw]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute -top-7 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
          <div className="pixel-panel px-8 py-2 text-center shadow-[0_6px_0_#09070f]">
            <h2 className="pixel-title whitespace-nowrap text-xl leading-none tracking-wide sm:text-2xl">
              {title}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="pixel-btn pixel-btn-crimson absolute -right-2 -top-5 z-30 h-11 w-11 p-0 text-white"
        >
          <X className="h-6 w-6 stroke-[3]" />
        </button>

        <div
          className="flex max-h-[88vh] w-full flex-col overflow-hidden bg-[#140f26] shadow-[0_14px_48px_rgba(0,0,0,0.92)]"
          style={{
            borderStyle: "solid",
            borderWidth: "16px",
            borderImageSource: "url('/sprites/ui/ui-modal-frame.png')",
            borderImageSlice: "180 180 180 180",
            borderImageRepeat: "stretch",
            imageRendering: "pixelated",
          }}
        >
          <div className="flex min-h-[34px] items-center justify-center border-b-2 border-amber-500/40 bg-gradient-to-r from-[#1c1333] via-[#2b1b4d] to-[#1c1333] px-5 pb-2 pt-6 text-center">
            {subtitle ? (
              <p className="text-sm font-bold tracking-wide text-amber-200/95">
                {subtitle}
              </p>
            ) : (
              <span className="h-1" />
            )}
          </div>
          <div className="haven-modal-body flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
