import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "hero",
        "page",
        "section",
        "card-heading",
        "body",
        "nav",
        "caption",
        "timestamp",
      ],
    },
  },
});

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
