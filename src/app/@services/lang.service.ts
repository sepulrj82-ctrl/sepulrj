import { Injectable } from "@angular/core";

import { TranslateService } from "@ngx-translate/core";
import { LocalStorageService } from "./local-storage.service";
import { environment } from "../../environments/environment";

@Injectable({
  providedIn: "root",
})
export class LangService {
  currentLocale: string = "";
  languageList: LanguageData[] = [
    { code: "en", flag: "uk", label: "English", value: LanguageType.English },
    { code: "ms", flag: "my", label: "Malay", value: LanguageType.Malay },
  ];

  constructor(
    private localStorageService: LocalStorageService,
    private translationService: TranslateService,
  ) {
    this.init();
  }

  async init(): Promise<void> {
    console.log("init lang service");
    await this.setLanguage(
      ((await this.localStorageService.getItem("lang")) ||
        environment.lang) as LanguageType,
    );
  }

  async setLanguage(language: LanguageType): Promise<void> {
    console.log("set language", language);
    this.currentLocale = language === "ms" ? "Malay" : "English";
    await this.localStorageService.setItem("lang", language);
    this.translationService.use(language);
  }

  get(key: string): string {
    return this.translationService.instant(key);
  }

  onLangChange(callback: () => void): void {
    this.translationService.onLangChange.subscribe(() => callback());
  }

  getBackendErrorMessage(errorCode: string): string {
    const key = `backend.${errorCode}`;
    const result = this.translationService.instant(key);

    return result !== key
      ? result
      : this.translationService.instant("backend.unknown");
  }

  getLcmsErrorMessage(errorCode: string): string {
    const key = `lcms.${errorCode}`;

    const result = this.translationService.instant(key);

    return result !== key
      ? result
      : this.translationService.instant("backend.unknown");
  }

    getLang() {
        return "";
    }
}

export enum LanguageType {
  English = "en",
  Malay = "ms",
}

export interface LanguageData {
  flag: string;
  code: string;
  label: string;
  value: LanguageType;
}
