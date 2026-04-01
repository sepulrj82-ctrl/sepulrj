import {AfterViewInit, Component, HostListener, OnInit, TemplateRef, ViewChild,} from "@angular/core";
import {NavigationEnd, Router, RouterOutlet} from "@angular/router";
import {ThemeModeService} from "@core/services/theme-mode.service";
import {TranslateModule} from "@ngx-translate/core";
import {filter} from "rxjs";
import {GoogleAnalyticsService} from "@services/google-analytics.service";
import {TourStepTemplateComponent} from "ngx-ui-tour-ng-bootstrap";
import {AnnouncementService} from "@services/announcement.service";
import {CarouselModule} from "ngx-owl-carousel-o";
import {NgClass, NgForOf} from "@angular/common";
import {AnnouncementDto} from "@services/gen";
import {NgbCarouselModule} from "@ng-bootstrap/ng-bootstrap";
import {BreakpointObserver, Breakpoints} from "@angular/cdk/layout";
import {environment} from "../environments/environment";
import { AuthService } from '@services/auth-service';   


@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    RouterOutlet,
    TranslateModule,
    TourStepTemplateComponent,
    CarouselModule,
    NgForOf,
    NgbCarouselModule,
    NgClass,
  ],
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.scss",
})
export class AppComponent implements OnInit, AfterViewInit {
  title = "demo2";
  isMobile = false;
  isProd = environment.production;

  @ViewChild("announcementModal") announcementModal!: TemplateRef<any>;
  private lastTouchEnd = 0;

  constructor(
    private themeModeService: ThemeModeService,
    private router: Router,
    private gas: GoogleAnalyticsService,
    public announcementService: AnnouncementService,
    private bp: BreakpointObserver,
    public cas: AuthService,
  ) {
    console.log("construct app component");
  }

  ngOnInit() {
    const loginType = this.cas.getLoginType();   // 'kiosk' atau 'portal'
    const path = window.location.pathname;       // contoh: '/', '/auth/login', '/withdrawal/start'

    // HANYA paksa redirect kalau user kiosk dan berada di root atau login portal
    if (
      loginType === 'kiosk' &&
      (path === '/' || path === '/auth/login')
    ) {
      this.router.navigate(['/auth/kiosk-login']);
    }
    
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.gas.trackPageView(event.urlAfterRedirects);
      });

    this.bp
      .observe([Breakpoints.Handset])
      .subscribe((res) => (this.isMobile = res.matches));
  }

  trackByFn(index: number, item: any) {
    return item.id || index;
  }

  ngAfterViewInit(): void {
    this.announcementService.registerModalTemplate(this.announcementModal);
  }

  openBanner(poster: AnnouncementDto) {
    // 1. Navigate to banner list view (if needed)
    this.announcementService.closeModal();
    this.router.navigate(["/announcement"], { queryParams: { id: poster.id } });
  }

  @HostListener("document:touchend", ["$event"])
  preventDoubleTapZoom(event: TouchEvent) {
    const now = new Date().getTime();
    if (now - this.lastTouchEnd <= 300) {
      event.preventDefault();
    }
    this.lastTouchEnd = now;
  }

  @HostListener("document:touchstart", ["$event"])
  preventMultiTouchZoom(event: TouchEvent) {
    if (event.touches.length > 1) {
      event.preventDefault();
    }
  }
}
