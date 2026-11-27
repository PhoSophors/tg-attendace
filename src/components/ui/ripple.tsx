import React, { type ComponentPropsWithoutRef, type CSSProperties } from "react"

import { cn } from "@/lib/utils"

interface RippleProps extends ComponentPropsWithoutRef<"div"> {
  mainCircleSize?: number
  mainCircleOpacity?: number
  numCircles?: number
  circleStep?: number
  circleClassName?: string
  duration?: string
}

export const Ripple = React.memo(function Ripple({
  mainCircleSize = 210,
  mainCircleOpacity = 0.24,
  numCircles = 8,
  circleStep = 70,
  circleClassName,
  duration = "2.2s",
  className,
  ...props
}: RippleProps) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 [mask-image:radial-gradient(circle_at_center,white_45%,transparent_92%)] select-none",
        className
      )}
      {...props}
    >
      {Array.from({ length: numCircles }, (_, i) => {
        const size = mainCircleSize + i * circleStep
        const opacity = Math.max(0.04, mainCircleOpacity - i * 0.045)
        const animationDelay = `${i * 0.08}s`

        return (
          <div
            key={i}
            className={cn(
              "animate-ripple absolute rounded-full border shadow-lg",
              circleClassName ?? "border-foreground/30 bg-foreground/20"
            )}
            style={
              {
                "--i": i,
                "--duration": duration,
                width: `${size}px`,
                height: `${size}px`,
                opacity,
                animationDelay,
                borderStyle: "solid",
                borderWidth: "1px",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%) scale(1)",
              } as CSSProperties
            }
          />
        )
      })}
    </div>
  )
})

Ripple.displayName = "Ripple"
