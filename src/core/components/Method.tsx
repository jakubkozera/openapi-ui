import React from "react";

export function Method({ method }: { method: string }) {
  return (
    <span className={`method method-${method.toLowerCase()}`}>
      {method.toUpperCase()}
    </span>
  );
}
