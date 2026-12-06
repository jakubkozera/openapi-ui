import React, { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";
import { IconButton } from "./IconButton";

export function InfoTip({
  label,
  children,
  trigger,
  active = true,
}: {
  label: string;
  children: ReactNode;
  trigger?: ReactNode;
  active?: boolean;
}) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    above: boolean;
  } | null>(null);
  const show = () => {
    if (!active) return;
    const rect = anchor.current?.getBoundingClientRect();
    if (!rect) return;
    const above = rect.bottom > window.innerHeight / 2;
    setPosition({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 368)),
      top: above ? rect.top - 6 : rect.bottom + 6,
      above,
    });
  };
  useEffect(() => {
    if (!position) return;
    const close = () => setPosition(null);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [position]);
  return (
    <span
      ref={anchor}
      className={`info-tip${trigger ? " variable-input" : ""}`}
      onMouseEnter={show}
      onMouseLeave={() => setPosition(null)}
      onFocus={show}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setPosition(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setPosition(null);
      }}
    >
      {trigger}
      {active && (
        <IconButton
          label={label}
          title={undefined}
          aria-describedby={position ? id : undefined}
          onClick={show}
        >
          <Info size={14} />
        </IconButton>
      )}
      {active &&
        position &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            className="info-tooltip"
            style={{
              left: position.left,
              top: position.top,
              transform: position.above ? "translateY(-100%)" : undefined,
            }}
          >
            {children}
          </div>,
          document.body,
        )}
    </span>
  );
}
