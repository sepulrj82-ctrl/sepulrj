import { Injectable } from "@angular/core";
import { fromEvent, map, Observable, startWith } from "rxjs";

const APP_PREFIX = "mw-";

@Injectable({ providedIn: "root" })
export class LocalStorageService {
  constructor() {}

  static loadInitialState() {
    return Object.keys(localStorage).reduce((state: any, storageKey) => {
      if (storageKey.includes(APP_PREFIX)) {
        state = state || {};
        const stateKey = storageKey
          .replace(APP_PREFIX, "")
          .toLowerCase()
          .split(".");
        let currentStateRef = state;
        stateKey.forEach((key, index) => {
          if (index === stateKey.length - 1) {
            currentStateRef[key] = JSON.parse(localStorage.getItem(storageKey));
            return;
          }
          currentStateRef[key] = currentStateRef[key] || {};
          currentStateRef = currentStateRef[key];
        });
      }
      return state;
    }, undefined);
  }

  setItem(key: string, value: any) {
    localStorage.setItem(`${APP_PREFIX}${key}`, JSON.stringify(value));
  }

  getItem(key: string) {
    return JSON.parse(localStorage.getItem(`${APP_PREFIX}${key}`));
  }

  removeItem(key: string) {
    localStorage.removeItem(`${APP_PREFIX}${key}`);
  }

  getAllItems() {
    const allItems: Record<string, any> = {};
    console.log(localStorage.length);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(APP_PREFIX)) {
        const storedValue = localStorage.getItem(key);
        try {
          allItems[key] = storedValue ? JSON.parse(storedValue) : null;
        } catch {
          allItems[key] = storedValue; // fallback if not JSON
        }
      }
    }

    return allItems;
  }

  clear(): void {
    const preserved: { [key: string]: string } = {};

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.includes("TourShown")) {
        const val = localStorage.getItem(key);
        if (val !== null) preserved[key] = val;
      }
    }

    localStorage.clear();

    Object.entries(preserved).forEach(([key, val]) => {
      localStorage.setItem(key, val);
    });
  }
}
