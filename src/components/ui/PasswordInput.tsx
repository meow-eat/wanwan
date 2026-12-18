"use client";

import { Eye, EyeOff } from "lucide-react";
import { type InputHTMLAttributes, useState } from "react";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

import { Input } from "./Input";

export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input
        {...props}
        type={shown ? "text" : "password"}
        className="pr-12"
        autoCapitalize="none"
      />
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-label={shown ? copy.common.hidePassword : copy.common.showPassword}
        aria-pressed={shown}
        className="text-text-muted size-touch absolute inset-y-0 right-1 my-auto flex items-center justify-center"
      >
        <Icon size={iconSize.md} aria-hidden />
      </button>
    </div>
  );
}
