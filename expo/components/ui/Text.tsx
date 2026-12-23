import { Text as RNText, type TextProps as RNTextProps } from "react-native";

import { cn } from "@/lib/utils";

interface TextProps extends RNTextProps {
  variant?: "default" | "title" | "subtitle" | "caption";
}

const variantStyles = {
  default: "font-body text-[17px] text-foreground",
  title: "font-display text-[28px] text-foreground",
  subtitle: "font-semi text-[17px] text-foreground",
  caption: "font-body text-[15px] text-muted-foreground",
};

export function Text({ variant = "default", className, ...props }: TextProps) {
  return <RNText className={cn(variantStyles[variant], className)} {...props} />;
}
