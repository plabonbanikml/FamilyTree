"use client";

import { Search, X } from "lucide-react";
import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function SearchInput({
  id,
  label = "Search",
  value,
  onChange,
  onClear,
  placeholder = "Search…",
  ...props
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <div className="relative">
      <label className="sr-only" htmlFor={inputId}>
        {label}
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-3 size-5 text-muted-foreground"
      />
      <Input
        {...props}
        id={inputId}
        type="search"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="pl-10 pr-12 [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && onClear && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-0 top-0"
          onClick={onClear}
          aria-label={`Clear ${label.toLowerCase()}`}
        >
          <X aria-hidden="true" className="size-4" />
        </Button>
      )}
    </div>
  );
}
