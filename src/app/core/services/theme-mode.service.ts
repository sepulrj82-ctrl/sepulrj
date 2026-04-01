import { Injectable } from "@angular/core";
import { BehaviorSubject } from "rxjs";
import { LocalStorageService } from "../../@services/local-storage.service";

@Injectable({
  providedIn: "root",
})
export class ThemeModeService {
  readonly currentTheme = new BehaviorSubject<string>("light");

  constructor(private ls: LocalStorageService) {
    // Change the theme based on whether there is a 'theme' parameter in the query string.
    const urlParams = new URLSearchParams(window.location.search);
    const themeParam = urlParams.get("theme");
    if (themeParam === "light" || themeParam === "dark") {
      this.toggleTheme(themeParam);
    }

    // Set initial localStorage 'theme' value based on the 'prefers-color-scheme' media query if 'null'
    if (this.getStoredTheme() === null) {
      this.setStoredTheme("light"); // or 'dark', whichever you prefer as default
    }

    // Set the initial theme.
    this.setTheme(this.getPreferredTheme());
  }

  getStoredTheme = () => this.ls.getItem("theme");
  setStoredTheme = (theme: string) => this.ls.setItem("theme", theme);

  getPreferredTheme = () => {
    const storedTheme = this.getStoredTheme();
    if (storedTheme) {
      return storedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  };

  setTheme = (theme: string) => {
    this.currentTheme.next(theme);
    document.documentElement.setAttribute("data-bs-theme", theme);
  };

  toggleTheme(theme: string) {
    this.currentTheme.next(theme);
    this.setStoredTheme(this.currentTheme.value);
    this.setTheme(this.currentTheme.value);
  }
}
