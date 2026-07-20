"use client";

import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

interface SearchBarProps {
  placeholder?: string;
  defaultValue?: string;
  className?: string;
  expandOnFocus?: boolean;
  onSearch?: (query: string) => void;
  /** If set, navigates to `/streamers?q=...` on submit */
  navigateOnSubmit?: boolean;
}

export function SearchBar({
  placeholder = "Search streamers…",
  defaultValue = "",
  className,
  expandOnFocus = true,
  onSearch,
  navigateOnSubmit = true,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(defaultValue);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    setQuery(defaultValue);
  }, [defaultValue]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    onSearch?.(q);
    if (navigateOnSubmit) {
      router.push(q ? `/streamers?q=${encodeURIComponent(q)}` : "/streamers");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "relative flex items-center transition-all duration-300",
        expandOnFocus && focused ? "w-full max-w-xl" : "w-full max-w-md",
        className
      )}
    >
      <Search
        className="pointer-events-none absolute left-3 h-4 w-4 text-neon/70"
        aria-hidden
      />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          onSearch?.(e.target.value);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        className={cn(
          "w-full rounded-xl border bg-black/40 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-zinc-500 outline-none transition",
          focused
            ? "border-neon shadow-neon-sm"
            : "border-neon/25 hover:border-neon/40"
        )}
        aria-label="Search"
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            onSearch?.("");
          }}
          className="absolute right-3 text-zinc-500 hover:text-neon"
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </form>
  );
}
