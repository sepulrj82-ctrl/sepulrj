import { Injectable, TemplateRef, ViewChild } from "@angular/core";
import { LocalStorageService } from "./local-storage.service";
import { take } from "rxjs/operators";
import { TourService, IStepOption } from "ngx-ui-tour-ng-bootstrap";
// Imports DTOs/Models from the models file
import { AnnouncementDto, UserDto } from "./gen/model/models";

// Imports Services from the specific api file
import { AnnouncementControllerService } from "./gen/api/announcementController.service";
import { UserControllerService } from "./gen/api/userController.service";
import { OwlOptions } from "ngx-owl-carousel-o";
import { SweetAlertService } from "./sweet-alert.service";
import { NgbModal, NgbModalRef } from "@ng-bootstrap/ng-bootstrap";
import { Router } from "@angular/router";
import { AuthService } from "./auth-service";

@Injectable({ providedIn: "root" })
export class AnnouncementService {
  posters: AnnouncementDto[] = [];
  announcementTemplate!: TemplateRef<any>;
  private modalRef: NgbModalRef | null = null;
  posterOptions: OwlOptions = {
    loop: true,
    mouseDrag: false,
    touchDrag: true,
    pullDrag: true,
    dots: false,
    autoplay: true,
    navSpeed: 700,
    nav: true,
    navText: [
      '<span class="custom-nav custom-prev">&#10094;</span>', // ←
      '<span class="custom-nav custom-next">&#10095;</span>', // →
    ],
    items: 1,
    autoplayTimeout: 5000,
    responsive: {
      0: {
        items: 1,
      },
      768: {
        items: 1,
      },
    },
  };

  userDto: UserDto;

  isLoading = false;
  constructor(
    private tourService: TourService<IStepOption>,
    private ls: LocalStorageService,
    private acs: AnnouncementControllerService,
    private sa: SweetAlertService,
    private modalService: NgbModal,
    private ucs: UserControllerService,
    private router: Router,
    private authService: AuthService,
  ) {
    this.userDto = this.authService.getUser();
    if (this.authService.isAuthenticated() && this.userDto) {
      this.getUserProfile();
    }
  }

  getUserProfile() {
    this.ucs.getUserByUuidGet(this.userDto?.uuid).subscribe(
      (res) => {
        this.userDto = res;
      },
      (error) => {},
    );
  }

  registerModalTemplate(template: TemplateRef<any>) {
    this.announcementTemplate = template;
  }

  getAnnouncement() {
    if (!this.announcementTemplate) return;

    this.isLoading = true;
    if (!this.ls.getItem("announcementShown")) {
      this.acs.getAnnouncementListGet().subscribe(
        (res) => {
          this.posters = res;
          this.isLoading = false;

          if (res.length > 0) {
            this.openAnnouncementModal(this.announcementTemplate);
          }
        },
        (error) => {
          this.isLoading = false;
        },
      );
    } else {
      this.openProfile();
    }
  }

  openAnnouncementModal(content: any) {
    this.closeModal();

    this.modalRef = this.modalService.open(content, {
      centered: true,
      size: "lg",
      animation: true,
      scrollable: false,
    });

    this.modalRef.result
      .then((result) => {
        if (result) {
          this.ls.setItem("announcementShown", "true");
          // Trigger update profile notification
        }
      })
      .catch(() => {
        // Modal dismissed, no action needed
        this.openProfile();
      });
  }

  openProfile() {
    this.ucs.getUserByUuidGet(this.userDto?.uuid).subscribe(
        (res) => {
          this.userDto = res;
          const profile = res?.userProfile;

          if (
              !profile?.phone ||
              !profile?.email ||
              !profile?.postcode ||
              !profile?.addressFirstLine ||
              !profile?.city ||
              !profile?.stateId ||
              !profile?.countryId
          ) {
            //Sila kemaskini maklumat profil
            this.sa.profileUpdateNotification("notify4").then((res) => {
              if (res.isConfirmed) {
                this.router.navigateByUrl("user-profile/profile/profile-edit");
              }
            });
          }

          if (
              !profile?.bankIdNo ||
              !profile?.bankAccountNo ||
              !profile?.bankAccountName ||
              !profile?.bankIdType
          ) {
            //Sila kemaskini maklumat bank
            this.sa.profileUpdateNotification("notify3").then((res) => {
              if (res.isConfirmed) {
                this.router.navigateByUrl("user-profile/profile/bank-info");
              }
            });
          }
        },
        (error) => {},
    );
  }

  closeModal() {
    if (this.modalRef) {
      this.modalRef.dismiss();
      this.modalRef = null;
    }
  }
}
