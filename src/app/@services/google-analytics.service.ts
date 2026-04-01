import {Injectable} from '@angular/core';

declare var gtag: Function;

@Injectable({
    providedIn: 'root'
})
export class GoogleAnalyticsService {

    private measurementId: string = 'G-Y43TMN56Q3';

    constructor() {
        if (typeof gtag !== 'function') {
            console.error("Google Analytics gtag.js script not loaded.");
        }
    }

    public trackPageView(path: string): void {
        if (typeof gtag === 'function') {
            gtag('config', this.measurementId, {
                'page_path': path,
            });
            console.log(`GA: PageView tracked for path: ${path}`);
        }
    }

    public trackEvent(eventName: string, eventParams: { [key: string]: any } = {}): void {
        if (typeof gtag === 'function') {
            gtag('event', eventName, eventParams);
            console.log(`GA: Event tracked: ${eventName}`, eventParams);
        }
    }
}
