import { useEffect, useRef, useState } from "react";

import { MATERIAL_SEARCH_MIN_LENGTH } from "@/lib/tasks/limits";
import { COMPLETE_MESSAGES } from "@/lib/tasks/messages";
import type { MaterialChoice } from "@/lib/tasks/materials";

import { searchMaterialsForCompletion, type SearchMaterialsResult } from "../../actions";

const SEARCH_DELAY_MS = 300;

/** The search of the material dialog: asked a moment after typing stops. */
export function useMaterialSearch() {
  const [term, setTerm] = useState("");
  const [answer, setAnswer] = useState<SearchMaterialsResult | null>(null);
  const [searching, setSearching] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Answers can arrive in another order than the questions: only the latest counts.
  const latest = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  function change(value: string) {
    setTerm(value);
    setAnswer(null);
    clearTimeout(timer.current);
    const ticket = ++latest.current;
    const text = value.trim();
    if (text.length < MATERIAL_SEARCH_MIN_LENGTH) {
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(async () => {
      let result: SearchMaterialsResult;
      try {
        result = await searchMaterialsForCompletion(text);
      } catch {
        result = { ok: false, message: COMPLETE_MESSAGES.searchFailed };
      }
      if (ticket === latest.current) {
        setSearching(false);
        setAnswer(result);
      }
    }, SEARCH_DELAY_MS);
  }

  const materials: MaterialChoice[] = answer?.ok ? answer.materials : [];
  let status = "";
  if (searching) {
    status = COMPLETE_MESSAGES.searching;
  } else if (answer && !answer.ok) {
    status = answer.message;
  } else if (answer) {
    status = materials.length
      ? COMPLETE_MESSAGES.found(materials.length)
      : COMPLETE_MESSAGES.noneFound(term.trim());
  }
  const hasMore = answer?.ok === true && answer.hasMore;
  return { term, change, materials, status, hasMore };
}
