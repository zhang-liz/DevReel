"use client";

import { FormEvent } from "react";
import { Button } from "@/components/ui-primitives";

export function UrlForm({
  url,
  isLoading,
  onUrlChange,
  onSubmit,
}: {
  url: string;
  isLoading: boolean;
  onUrlChange: (url: string) => void;
  onSubmit: () => void;
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-[1.5rem] border border-[var(--line)] bg-white/50 p-3 shadow-inner shadow-white/60 md:flex-row"
    >
      <input
        value={url}
        onChange={(event) => onUrlChange(event.target.value)}
        placeholder="https://company.com"
        className="min-h-14 flex-1 rounded-full border border-transparent bg-transparent px-4 text-base font-semibold outline-none placeholder:text-[var(--muted)] focus:border-[var(--line)] focus:bg-white/60"
        type="url"
        required
      />
      <Button type="submit" disabled={isLoading}>
        {isLoading ? "Studying site..." : "Generate concepts"}
      </Button>
    </form>
  );
}
