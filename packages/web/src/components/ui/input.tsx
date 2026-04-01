import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-white/[0.1] bg-[#0a0a1a] px-3 py-1 text-base transition-colors duration-200 outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[#555] focus-visible:border-[#2d8cf0]/50 focus-visible:ring-2 focus-visible:ring-[#2d8cf0]/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[#e5484d]/50 aria-invalid:ring-2 aria-invalid:ring-[#e5484d]/20 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
