import { Component, OnInit, TemplateRef, ViewChild } from "@angular/core";
import {
  NgbAlert,
  NgbCarouselModule,
  NgbDropdownModule,
  NgbModal,
} from "@ng-bootstrap/ng-bootstrap";
import {
  AnnouncementControllerService,
  AnnouncementDto,
  ContactUsControllerService,
  ContactUsDto,
  GetPagedAnnouncementQuery,
} from "@services/gen";
import { DatePipe, NgForOf, NgIf } from "@angular/common";
import { SpinnerComponent } from "@views/pages/@shared/spinner/spinner.component";
import { ActivatedRoute } from "@angular/router";
import { animate, style, transition, trigger } from "@angular/animations";
import { AnnouncementService } from "@services/announcement.service";
import { CarouselModule } from "ngx-owl-carousel-o";
import { TranslatePipe } from "@ngx-translate/core";
import { DomSanitizer } from "@angular/platform-browser";
import { ExternalLinksDirectiveDirective } from "@core/directive/external-links-directive.directive";
import { LangService } from "@services/lang.service";

@Component({
  selector: "app-announcement-user-list",
  standalone: true,
  imports: [
    NgbDropdownModule,
    DatePipe,
    NgIf,
    SpinnerComponent,
    NgForOf,
    CarouselModule,
    NgbCarouselModule,
    TranslatePipe,
    NgbAlert,
    ExternalLinksDirectiveDirective,
  ],
  styleUrls: ["./announcement-user-list.component.scss"],
  templateUrl: "./announcement-user-list.component.html",
  animations: [
    trigger("fadeIn", [
      transition(":enter", [
        style({ opacity: 0, transform: "translateY(10px)" }),
        animate(
          "500ms ease-out",
          style({ opacity: 1, transform: "translateY(0)" }),
        ),
      ]),
    ]),
  ],
})
export class AnnouncementUserListComponent implements OnInit {
  announcements: AnnouncementDto[] = [];
  isLoading = false;
  selectedAnnouncement: AnnouncementDto | null = null;
  contactUs: ContactUsDto | null = null;
  // Pagination controls
  page = 1;
  pageSize = 6;
  pagedAnnouncements: AnnouncementDto[] = [];
  @ViewChild("announcementModal") announcementModal!: TemplateRef<any>;

  isMobile = false;

  constructor(
    private acs: AnnouncementControllerService,
    private modalService: NgbModal,
    private cus: ContactUsControllerService,
    private route: ActivatedRoute,
    public as: AnnouncementService,
    private sanitizer: DomSanitizer,
    public langService: LangService,
  ) {}

  ngOnInit() {
    this.isMobile = window.innerWidth <= 768;
    window.addEventListener("resize", () => {
      this.isMobile = window.innerWidth <= 768;
    });

    this.getContactInfo();
    this.getAnnouncementList();
  }

  getAnnouncementList() {
    const command = {
      isActive: true,
      pageRequest: {
        page: 0,
        size: 100,
        orders: [{ property: "id", direction: "DESC" }],
      },
    } as GetPagedAnnouncementQuery;

    this.isLoading = true;
    this.acs.getPagedAnnouncementPost(command).subscribe(
      (res) => {
        this.announcements = res.content;
        this.setPagedAnnouncements();
        this.triggerModalOnStart();
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  setPagedAnnouncements() {
    const start = (this.page - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.pagedAnnouncements = this.announcements.slice(start, end);
  }

  onPageChange(newPage: number) {
    this.page = newPage;
    this.setPagedAnnouncements();
    window.scrollTo({ top: 0, behavior: "smooth" }); // smooth scroll to top on page change
  }

  triggerModalOnStart() {
    this.route.queryParams.subscribe((params) => {
      const id = params["id"];
      if (id) {
        const poster = this.announcements.find((p) => p.id == id);
        if (poster) {
          this.selectedAnnouncement = poster;
          this.openAnnouncementModal(this.selectedAnnouncement);
        }
      }
    });
  }

  openAnnouncementModal(item: AnnouncementDto) {
    this.selectedAnnouncement = item;
    this.modalService.open(this.announcementModal, {
      size: "lg",
      scrollable: true,
      centered: true,
      windowClass: "modal-fade-in", // custom class for modal fade if needed
    });
  }

  getContactInfo() {
    this.cus.getContactUsGet().subscribe(
      (res) => {
        this.contactUs = res;
      },
      (error) => {},
    );
  }

  protected readonly Math = Math;

  onImageError(event: Event) {
    const target = event.target as HTMLImageElement;
    target.src = "assets/images/no-image.png";
  }
}
