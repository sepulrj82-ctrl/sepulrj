import {
  ApplicationConfig,
  importProvidersFrom,
  provideZoneChangeDetection,
} from "@angular/core";
import { provideRouter, withInMemoryScrolling } from "@angular/router";

import routes from "./app.routes";
import { provideAnimationsAsync } from "@angular/platform-browser/animations/async";

import { SweetAlert2Module } from "@sweetalert2/ngx-sweetalert2";
import { provideHighlightOptions } from "ngx-highlightjs";
import { BASE_PATH } from "./@services/gen";
import { environment } from "../environments/environment";
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
} from "@angular/common/http";
import { TranslateLoader, TranslateModule } from "@ngx-translate/core";
import { TranslateHttpLoader } from "@ngx-translate/http-loader";
import { NgIdleKeepaliveModule } from "@ng-idle/keepalive";
import { TourNgBootstrapModule } from "ngx-ui-tour-ng-bootstrap";
import { registerLocaleData } from "@angular/common";
import localeMs from "@angular/common/locales/ms";
import { JwtInterceptor } from "./core/interceptors/jwt.interceptor";

const highlightOptions = {
  coreLibraryLoader: () => import("highlight.js/lib/core"),
  languages: {
    typescript: () => import("highlight.js/lib/languages/typescript"),
    scss: () => import("highlight.js/lib/languages/scss"),
    xml: () => import("highlight.js/lib/languages/xml"),
  },
};

// Translation loader factory
export function httpLoaderFactory(http: HttpClient): TranslateHttpLoader {
  return new TranslateHttpLoader(http, "/i18n/", ".json");
}

registerLocaleData(localeMs, "ms");

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: BASE_PATH, useValue: environment.apiUrl },
    provideHttpClient(withInterceptorsFromDi()),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
        routes,
        withInMemoryScrolling({ scrollPositionRestoration: "top" }),
    ),
    provideAnimationsAsync(),
    importProvidersFrom([SweetAlert2Module.forRoot()]),
    provideHighlightOptions(highlightOptions),
    importProvidersFrom(NgIdleKeepaliveModule.forRoot()),
    importProvidersFrom([
      TranslateModule.forRoot({
        defaultLanguage: 'en',
        loader: {
          provide: TranslateLoader,
          useFactory: httpLoaderFactory,
          deps: [HttpClient],
        },
      }),
    ]),
    importProvidersFrom(TourNgBootstrapModule),
    { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
  ],
};