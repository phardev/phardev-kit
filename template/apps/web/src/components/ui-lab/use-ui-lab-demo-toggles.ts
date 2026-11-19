"use client";

import { type OneButtonState } from "@repo/ui";
import { useState } from "react";

export function useUiLabDemoToggles() {
  const [oneButtonState, setOneButtonState] = useState<OneButtonState>("empty");
  const [checked, setChecked] = useState(true);
  const [notify, setNotify] = useState(false);
  const [plan, setPlan] = useState("pro");
  const [segment, setSegment] = useState("semaine");
  const [qty, setQty] = useState(2);
  const [volume, setVolume] = useState(40);
  return {
    oneButtonState,
    setOneButtonState,
    checked,
    setChecked,
    notify,
    setNotify,
    plan,
    setPlan,
    segment,
    setSegment,
    qty,
    setQty,
    volume,
    setVolume,
  };
}