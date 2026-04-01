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
  PointOfInterest,
  PointOfInterestControllerService,
  PointOfInterestDto,
  UpsertPointOfinterestCommand,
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
import { BtnProcessComponent } from "../../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-point-of-interest",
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
  ],
  templateUrl: "./point-of-interest-create.component.html",
  styleUrl: "./point-of-interest-create.component.scss",
})
export class PointOfInterestCreateComponent implements OnInit {
  isLoading: boolean = false;
  isSubmitting: boolean = false;

  id: number;
  poiDto: PointOfInterestDto;
  isEditMode = false;

  constructor(
    private pointOfInterestControllerService: PointOfInterestControllerService,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private authService: AuthService,
    private router: Router,
    protected httpClient: HttpClient,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? Number(params["id"]) : null;
      if (this.id) {
        this.isEditMode = true;
        this.getPoi();
      } else {
        this.initUser();
      }
    });
  }

  initUser() {
    this.poiDto = {} as PointOfInterestDto;
  }

  getPoi() {
    this.isLoading = true;
    this.pointOfInterestControllerService
      .getPointOfInterestByIdGet(
        this.id,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.poiDto = res;
          console.log(this.poiDto);
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
          console.log(error);
        },
      );
  }

  prepare(): UpsertPointOfinterestCommand {
    let _model: PointOfInterestDto = { ...this.poiDto } as PointOfInterestDto;
    return { pointOfInterest: _model };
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

    this.sweetAlertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const _command = this.prepare();

        this.pointOfInterestControllerService
          .upsertPointOfInterestPost(_command)
          .subscribe(
            (res) => {
              this.isSubmitting = false;
              this.sweetAlertService.successMessage(
                this.isEditMode ? "update" : "create",
              );

              this.router.navigateByUrl("/admin/setting/poi");
            },
            (error) => {
              this.isSubmitting = false;
              this.sweetAlertService.errorMessage(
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

  onBack() {
    this.router.navigateByUrl("/admin/setting/poi");
  }

  protected readonly PointOfInterest = PointOfInterest;
  protected readonly TypeEnum = PointOfInterest.TypeEnum;
}
