import {NgClass, NgIf} from "@angular/common";
import {Component, OnDestroy, OnInit} from "@angular/core";
import {ActivatedRoute, Router, RouterLinkActive, RouterOutlet,} from "@angular/router";
import {NgbCollapseModule} from "@ng-bootstrap/ng-bootstrap";
import {CountInquiryDto, InquiryControllerService, InquiryDto, UserDto,} from "@services/gen";
import {AuthService} from "@services/auth-service";
import {interval, of, Subscription, switchMap} from "rxjs";
import {TranslatePipe} from "@ngx-translate/core";
import TypeEnum = InquiryDto.TypeEnum;

@Component({
  selector: "app-inquiry",
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLinkActive,
    NgbCollapseModule,
    NgClass,
    TranslatePipe,
    NgIf,
  ],
  templateUrl: "./inquiry.component.html",
  styleUrl: "./inquiry.component.scss",
})
export class InquiryComponent implements OnInit, OnDestroy {
  userDto: any;
  public isAsideNavCollapsed = true;
  countInquiryDto: CountInquiryDto;
  countInbox = 0;
  countComplaint = 0;
  countFeedback = 0;
  countInquiry = 0;
  typeEnum: InquiryDto.TypeEnum;
  pollingSubscription: Subscription;

  constructor(
    private router: Router,
    private authService: AuthService,
    private route: ActivatedRoute,
    private inquiryControllerService: InquiryControllerService,
  ) {}

  ngOnInit() {
    this.userDto = this.authService.getUser();
    // this.startInquiryPolling();

    const allowedTypes = [
      TypeEnum.Inquiry,
      TypeEnum.Feedback,
      TypeEnum.Complaint,
      TypeEnum.Inbox,
    ] as const;

    this.route.queryParams.subscribe((params) => {
      const typeParam = params["type"];
      if (typeParam != null) {
        this.typeEnum = allowedTypes.includes(typeParam)
          ? (typeParam as InquiryDto.TypeEnum)
          : TypeEnum.Inbox;
      } else {
        this.typeEnum = TypeEnum.Inbox;
        this.onInbox(null, this.typeEnum);
      }

      this.getCountInquiry();
    });
  }

  ngOnDestroy() {
    this.stopInquiryPolling();
  }

  onInbox(evt: Event | null, typeEnum: TypeEnum) {
    if (evt) {
      evt.preventDefault();
    }

    const url = this.userDto.roles.includes(
      UserDto.RoleEnum.RoleAdmin.toString(),
    )
      ? "/admin/inquiry/inbox"
      : "/inquiry/inbox";

    this.router.navigate([url], {
      queryParams: { type: typeEnum, refresh: Date.now() },
    });
  }

  onCompose() {
    const base = this.userDto.roles.includes(
      UserDto.RoleEnum.RoleAdmin.toString(),
    )
      ? "/admin/inquiry/compose"
      : "/inquiry/compose";
    this.router.navigateByUrl(`${base}?type=${this.typeEnum}`);
  }

  onBack() {
    const base = this.userDto.roles.includes(
      UserDto.RoleEnum.RoleAdmin.toString(),
    )
      ? "/admin/inquiry/inbox"
      : "/inquiry/inbox";
    this.router.navigateByUrl(`${base}?type=${this.typeEnum}`);
  }

  getIsBack(): boolean {
    const url = this.router.url;
    return ["/inquiry/compose"].some((path) => url.includes(path));
  }

  getIsRead(): boolean {
    const url = this.router.url;
    return [
      // "/admin/inquiry/read",
      "/inquiry/inbox",
      "/inquiry/read",
      // "/admin/inquiry/compose",
    ].some((path) => url.includes(path));
  }

  allowCompose(): boolean {
    return this.userDto.roles.includes(
      UserDto.RoleEnum.RoleContributor.toString(),
    );
  }

  getCountInquiry() {
    this.inquiryControllerService
      .getCountInquiryQueryHandlerGet(this.userDto.uuid)
      .subscribe(
        (res) => this.updateInquiryCounts(res),
        (error) => console.error("Error fetching inquiry count:", error),
      );
  }

  private updateInquiryCounts(res: CountInquiryDto) {
    this.countInquiryDto = res;
    this.countComplaint = res.countComplaint;
    this.countFeedback = res.countFeedback;
    this.countInquiry = res.countInquiry;
    this.countInbox = res.countInbox;
  }

  startInquiryPolling() {
    this.pollingSubscription = interval(60000) // every 10 seconds
      .pipe(
        switchMap(() =>
          document.visibilityState === "visible"
            ? this.inquiryControllerService.getCountInquiryQueryHandlerGet(
                this.userDto.uuid,
              )
            : of(null),
        ),
      )
      .subscribe(
        (res) => {
          if (res) {
            this.updateInquiryCounts(res);
          }
        },
        (error) => {
          console.error("Error fetching inquiry count:", error);
        },
      );
  }

  stopInquiryPolling() {
    if (this.pollingSubscription) {
      this.pollingSubscription.unsubscribe();
    }
  }

  getActiveInquiryType(): InquiryDto.TypeEnum | null {
    const url = new URL(window.location.href);
    const type = url.searchParams.get("type");
    if (type === TypeEnum.Inquiry) return TypeEnum.Inquiry;
    if (type === TypeEnum.Feedback) return TypeEnum.Feedback;
    if (type === TypeEnum.Complaint) return TypeEnum.Complaint;
    if (type === TypeEnum.Inbox) return TypeEnum.Inbox;
    return null;
  }

  isInquiryTypeActive(type: InquiryDto.TypeEnum): boolean {
    return this.getActiveInquiryType() === type;
  }

  protected readonly InquiryDto = InquiryDto;
  protected readonly TypeEnum = TypeEnum;
  protected readonly UserDto = UserDto;
}
