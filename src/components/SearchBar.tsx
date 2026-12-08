"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, Sparkles, X } from "lucide-react";
import type { SearchMode } from "@/types/academic";

const SEARCH_MODES: { value: SearchMode; label: string; placeholder: string }[] = [
  {
    value: "all",
    label: "All Fields",
    placeholder: "Search scientific topics, questions, papers, or paste a DOI...",
  },
  {
    value: "title",
    label: "Title",
    placeholder: "Search by exact or partial article title...",
  },
  {
    value: "author",
    label: "Author",
    placeholder: "Search by researcher name (e.g. Jennifer Doudna)...",
  },
  {
    value: "doi",
    label: "DOI",
    placeholder: "Enter a DOI (e.g. 10.1038/s41586-020-2649-2)...",
  },
  {
    value: "institution",
    label: "Institution",
    placeholder: "Search by university or research institute (e.g. MIT, CERN)...",
  },
];

interface SearchBarProps {
  initialQuery?: string;
  initialMode?: SearchMode;
  variant?: "hero" | "compact";
  onSearchSubmit?: (query: string, mode: SearchMode) => void;
}

export function SearchBar({
  initialQuery = "",
  initialMode = "all",
  variant = "hero",
  onSearchSubmit,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<SearchMode>(initialMode);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2 || mode === "doi") {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/suggestions?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions?: string[] };
        setSuggestions(data.suggestions ?? []);
        setActiveIndex(-1);
      } catch {
        // Ignore aborted or failed suggestion lookups
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, mode]);

  const submitSearch = (targetQuery = query, targetMode = mode) => {
    const clean = targetQuery.trim();
    if (!clean) return;
    setShowSuggestions(false);
    if (onSearchSubmit) {
      onSearchSubmit(clean, targetMode);
    } else {
      const params = new URLSearchParams({ q: clean, mode: targetMode });
      router.push(`/search?${params.toString()}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const picked = suggestions[activeIndex];
      setQuery(picked);
      submitSearch(picked, mode);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const activeModeObj =
    SEARCH_MODES.find((m) => m.value === mode) ?? SEARCH_MODES[0];

  const isHero = variant === "hero";

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Mode selector tabs */}
      <div
        className={`mb-2.5 flex flex-wrap items-center gap-1.5 ${
          isHero ? "justify-center sm:justify-start" : ""
        }`}
        role="tablist"
        aria-label="Search field mode"
      >
        {SEARCH_MODES.map((m) => {
          const selected = mode === m.value;
          return (
            <button
              key={m.value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setMode(m.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                selected
                  ? isHero
                    ? "bg-accent-400 text-navy-950 shadow-sm"
                    : "bg-navy-900 text-white shadow-sm"
                  : isHero
                    ? "bg-navy-800/80 text-slate-300 hover:bg-navy-700 hover:text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-navy-900"
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Main Search Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitSearch();
        }}
        className={`group relative flex items-center rounded-2xl border transition-all ${
          isHero
            ? "border-white/15 bg-white p-1.5 shadow-2xl shadow-black/30 focus-within:border-accent-400 focus-within:ring-4 focus-within:ring-accent-400/20"
            : "border-slate-300 bg-white p-1 shadow-sm focus-within:border-accent-500 focus-within:ring-4 focus-within:ring-accent-500/15"
        }`}
      >
        <div className="flex items-center pl-3.5 pr-2 text-slate-400">
          <Search className={isHero ? "h-5 w-5" : "h-4 w-4"} />
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => {
            if (suggestions.length > 0) setShowSuggestions(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={activeModeObj.placeholder}
          aria-label="Academic search query"
          maxLength={300}
          className={`w-full bg-transparent text-navy-900 placeholder:text-slate-400 focus:outline-none ${
            isHero ? "py-3 text-base sm:text-lg" : "py-2 text-sm sm:text-base"
          }`}
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSuggestions([]);
            }}
            aria-label="Clear search query"
            className="mr-1 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <button
          type="submit"
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl bg-navy-900 font-medium text-white transition-all hover:bg-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-400 ${
            isHero
              ? "px-5 py-3 text-sm sm:px-6 sm:text-base"
              : "px-4 py-2 text-sm"
          }`}
        >
          <span>Search</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {/* Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div
          className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
          role="listbox"
          aria-label="Academic search suggestions"
        >
          <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-3.5 py-1.5 text-[11px] font-medium text-slate-500">
            <Sparkles className="h-3 w-3 text-accent-500" />
            <span>Academic Topic Suggestions</span>
          </div>
          <ul>
            {suggestions.map((item, idx) => (
              <li key={item}>
                <button
                  type="button"
                  role="option"
                  aria-selected={idx === activeIndex}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setQuery(item);
                    submitSearch(item, mode);
                  }}
                  className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors ${
                    idx === activeIndex
                      ? "bg-accent-500/10 text-accent-600"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{item}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
