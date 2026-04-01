import { Component, OnInit } from "@angular/core";
import { FormsModule, NgForm } from "@angular/forms";
import { NgClass, NgIf } from "@angular/common";
import { ActivatedRoute, Router } from "@angular/router";
import {
  BenefitProgramCategory,
  BenefitProgramCategoryDto,
  BenefitProgramControllerService,
  FileUploadDto,
  UpsertBenefitProgramCategoryCommand
} from "../../../../../../@services/gen";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import { FileUpload2Component, UploadResultPayload } from "../../../../@shared/file-upload2/file-upload2.component";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";

@Component({
  selector: "app-benefit-category-edit",
  standalone: true,
  imports: [
    NgIf,
    NgClass,
    TranslatePipe,
    FormsModule,
    CardComponent,
    CardContentComponent,
    CardHeaderComponent,
    CardFooterComponent,
    FileUpload2Component,
    BtnProcessComponent,
  ],
  templateUrl: "./benefit-category-edit.component.html",
  styleUrl: "./benefit-category-edit.component.scss",
})
export class BenefitCategoryEditComponent implements OnInit {
  categoryDto: BenefitProgramCategoryDto = {};
  id: number | null = null;
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  isEditMode = false;
  existingLogoImage: FileUploadDto | null = null;
  uploadedLogoUrl: string | null = null;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private benefitProgramControllerService: BenefitProgramControllerService,
    private sweetAlertService: SweetAlertService,
    private tl: TranslateService,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? parseInt(params["id"]) : null;
      this.isEditMode = !!this.id;
      
      if (this.isEditMode) {
        this.getCategory();
      } else {
        this.initCategory();
      }
    });
  }

  initCategory() {
    this.categoryDto = {
      name: "",
      description: "",
      logoUrl: null,
    };
  }

  getCategory() {
    if (!this.id) return;
    
    this.isLoading = true;
    this.benefitProgramControllerService
      .getBenefitProgramCategoryByIdGet(this.id)
      .subscribe({
        next: (res) => {
          this.categoryDto = res;
          this.isLoading = false;
        },
        error: (error) => {
          console.error(error);
          this.isLoading = false;
          this.router.navigateByUrl("/admin/benefit-category/list");
        },
      });
  }

  onLogoUploaded(payload: UploadResultPayload) {
    if (payload.fileUploadDto) {
      this.categoryDto.logoUrl = payload.fileUploadDto.publicLink;
      this.existingLogoImage = payload.fileUploadDto;
      
      // Set the uploaded logo URL for preview in create mode
      if (!this.isEditMode) {
        this.uploadedLogoUrl = payload.fileUploadDto.publicLink;
      }
    }
  }

  onLogoRemoved() {
    // This is called when the new upload is removed, not the current logo
    this.existingLogoImage = null;
    this.uploadedLogoUrl = null;
  }

  removeCurrentLogo() {
    this.sweetAlertService
      .confirmAction(
        "delete",
        this.tl.instant("admin.benefitCategory.edit.confirmRemoveLogoText"),
        this.tl.instant("admin.benefitCategory.edit.confirmRemoveLogo")
      )
      .then((result) => {
        if (result.isConfirmed) {
          this.categoryDto.logoUrl = null;
        }
      });
  }

  removeUploadedLogo() {
    this.sweetAlertService
      .confirmAction(
        "delete",
        this.tl.instant("admin.benefitCategory.edit.confirmRemoveLogoText"),
        this.tl.instant("admin.benefitCategory.edit.confirmRemoveLogo")
      )
      .then((result) => {
        if (result.isConfirmed) {
          this.categoryDto.logoUrl = null;
          this.uploadedLogoUrl = null;
          this.existingLogoImage = null;
        }
      });
  }

  prepare(): UpsertBenefitProgramCategoryCommand {
    const category: BenefitProgramCategory = {
      id: this.categoryDto.id,
      name: this.categoryDto.name,
      description: this.categoryDto.description,
      logoUrl: this.categoryDto.logoUrl,
    };

    return {
      category: category,
    };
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

    this.sweetAlertService
      .confirmAction(this.isEditMode ? "update" : "create")
      .then((result) => {
        if (result.isConfirmed) {
          this.isSubmitting = true;

          const command = this.prepare();

          this.benefitProgramControllerService
            .upsertBenefitProgramCategoryPost(command)
            .subscribe({
              next: (res) => {
                this.sweetAlertService.successMessage(
                  this.isEditMode ? "update" : "create"
                );
                this.router.navigateByUrl("/admin/benefit-category/list");
              },
              error: (error) => {
                this.isSubmitting = false;
                this.sweetAlertService.errorMessage(
                  this.isEditMode ? "update" : "create",
                  error?.error?.message
                );
              },
            });
        } else {
          this.isSubmitting = false;
        }
      });
  }

  onBack() {
    this.router.navigateByUrl("/admin/benefit-category/list");
  }
}