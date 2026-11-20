"use client";

import { useState } from "react";

export function useUiLabDemoInputs() {
  const [fruit, setFruit] = useState("");
  const [selectValue, setSelectValue] = useState("b");
  const [date, setDate] = useState("");
  const [range, setRange] = useState({ from: "", to: "" });
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  return { fruit, setFruit, selectValue, setSelectValue, date, setDate, range, setRange, search, setSearch, saving, setSaving };
}