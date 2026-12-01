"use client";

import { useEffect, useState } from "react";

/** The jeweller's own shop details, kept in this browser only. Used on quotes and rate cards. */
export const BUSINESS_KEY = "aw-business";
export const EMPTY_BUSINESS = { name: "", phone: "", address: "" };

export function readBusiness() {
  try {
    const value = JSON.parse(localStorage.getItem(BUSINESS_KEY) || "null");
    return value && typeof value === "object" ? { ...EMPTY_BUSINESS, ...value } : EMPTY_BUSINESS;
  } catch {
    return EMPTY_BUSINESS;
  }
}

export function saveBusiness(profile) {
  try {
    localStorage.setItem(BUSINESS_KEY, JSON.stringify(profile));
  } catch {
    // Applies for this visit only.
  }
  window.dispatchEvent(new Event("aw-business-change"));
}

export function useBusiness() {
  const [profile, setProfile] = useState(EMPTY_BUSINESS);
  useEffect(() => {
    const load = () => setProfile(readBusiness());
    const timer = setTimeout(load, 0); // localStorage is browser-only: read after mount
    window.addEventListener("aw-business-change", load);
    window.addEventListener("storage", load);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("aw-business-change", load);
      window.removeEventListener("storage", load);
    };
  }, []);
  return profile;
}
