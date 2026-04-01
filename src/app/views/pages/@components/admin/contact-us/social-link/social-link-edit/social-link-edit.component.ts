import { Component, OnInit } from "@angular/core";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import {
  DatePipe,
  KeyValuePipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
  TitleCasePipe,
} from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import {
    ContactLinkDto, ContactUsControllerService, FileUploadDto, UpsertContactLinkCommand,
} from "../../../../../../../@services/gen";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { ActivatedRoute, Router } from "@angular/router";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";
import { AuthService } from "../../../../../../../@services/auth-service";
import { FormatAddressPipe } from "../../../../../../../core/pipe/format-address.pipe";
import { HttpClient } from "@angular/common/http";
import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../../@shared/card/card-footer/card-footer.component";
import { CardHeaderComponent } from "../../../../../@shared/card/card-header/card-header.component";
import {BtnProcessComponent} from "../../../../../@shared/btn-process/btn-process.component";
import {FileUpload2Component} from "@views/pages/@shared/file-upload2/file-upload2.component";

@Component({
  selector: "app-social-link-edit",
  standalone: true,
    imports: [
        ReactiveFormsModule,
        NgSwitch,
        NgIf,
        NgSwitchCase,
        NgForOf,
        TranslatePipe,
        FormsModule,
        SpinnerComponent,
        TitleCasePipe,
        KeyValuePipe,
        NgClass,
        DatePipe,
        FormatAddressPipe,
        BtnSpinnerComponent,
        CardComponent,
        CardContentComponent,
        CardFooterComponent,
        CardHeaderComponent,
        BtnProcessComponent,
        FileUpload2Component,
    ],
  templateUrl: "./social-link-edit.component.html",
  styleUrl: "./social-link-edit.component.scss",
})
export class SocialLinkEditComponent implements OnInit {
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  id: number;
  socialLink: ContactLinkDto;
  isEditMode = false;
  existingFilesThumbnail: FileUploadDto;
  fallbackImage = "/images/others/placeholder.jpg";

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    protected httpClient: HttpClient,
    private as: AuthService,
    private sa: SweetAlertService,
    private cus: ContactUsControllerService) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? Number(params["id"]) : null;
      if (this.id) {
        this.isEditMode = true;
        this.getSocialLink();
      } else {
        this.initUser();
      }
    });
  }

  initUser() {
    this.socialLink = {
        title: "",
        urlLink: "",
        thumbnailImageUrl: ""
    } as ContactLinkDto;
  }

  getSocialLink() {
    this.isLoading = true;
    this.cus
      .getContactLinkGet(this.id)
      .subscribe(
        (res) => {
          this.socialLink = res;

          const existingThumbnail: FileUploadDto = {
            entryId: null,
            publicLink: this.socialLink.thumbnailImageUrl,
          };

          this.existingFilesThumbnail = existingThumbnail;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
          console.log(error);
        },
      );
  }

  prepare(): UpsertContactLinkCommand {
    let _model: ContactLinkDto = { ...this.socialLink } as ContactLinkDto;
    return { contactLink: _model };
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) {
      return;
    }

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    this.sa.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const _command = this.prepare();

        this.cus.upsertContactLinkPost(_command)
          .subscribe(
            (res) => {
              this.socialLink = res;
              this.isSubmitting = false;
              this.sa.successMessage(
                this.isEditMode ? "update" : "create",
              );
              this.router.navigateByUrl(
                "/admin/contact-us/social-link/list",
              );
            },
            (error) => {
              this.isSubmitting = false;
              this.sa.errorMessage(
                this.isEditMode ? "update" : "create",
                error?.error?.message,
              );
            },
          );
      } else {
        this.isSubmitting = false;
      }
    });
  }

    onBack() { this.router.navigateByUrl("/admin/contact-us/social-link/list"); }

    getUploadResultThumbnail(evt) {
        this.socialLink.thumbnailImageUrl = evt?.fileUploadDto?.publicLink;
    }

    removeUploader() {}

    handleImgError(event: Event): void {
        const target = event.target as HTMLImageElement;

        // Avoid re-triggering error if fallback also fails
        if (target.src.indexOf(this.fallbackImage) === -1) {
            target.src = this.fallbackImage;
        }
    }
}
