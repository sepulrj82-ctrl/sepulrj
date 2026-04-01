import { Component, OnInit } from "@angular/core";
import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { FormsModule } from "@angular/forms";
import { NgForOf, NgIf, NgSwitch, NgSwitchCase } from "@angular/common";
import { NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterLinkActive,
} from "@angular/router";
import {
  Nominee,
  NomineeControllerService,
  NomineeDto,
  UpsertNomineeCommand,
} from "../../../../../../../@services/gen";
import { CardHeaderComponent } from "../../../../../@shared/card/card-header/card-header.component";
import { CardComponent } from "../../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../../@shared/card/card-footer/card-footer.component";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";
import { TranslatePipe } from "@ngx-translate/core";

@Component({
  selector: "app-nominee-edit",
  standalone: true,
  imports: [
    BtnSpinnerComponent,
    FormsModule,
    NgForOf,
    NgbPagination,
    RouterLink,
    RouterLinkActive,
    NgIf,
    CardHeaderComponent,
    CardComponent,
    CardContentComponent,
    CardFooterComponent,
    SpinnerComponent,
    NgSwitch,
    NgSwitchCase,
    TranslatePipe,
  ],
  templateUrl: "./nominee-view.component.html",
  styleUrl: "./nominee-view.component.scss",
})
export class NomineeViewComponent implements OnInit {
  id: number | null = null;
  nomineeDto: NomineeDto;
  isSubmitting: boolean = false;
  isLoading: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private nomineeControllerService: NomineeControllerService,
    private router: Router,
    private sweetAlertService: SweetAlertService,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? Number(params["id"]) : null;
      this.getNominee();
    });
  }

  getNominee() {
    this.isLoading = true;
    this.nomineeControllerService.getNomineeByIdGet(this.id).subscribe(
      (res) => {
        this.nomineeDto = res;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
        console.log(error);
      },
    );
  }

  onEdit() {
    this.router.navigateByUrl(
      "/user-profile/profile/nominee/edit?id=" + this.id,
    );
  }

  prepareDelete(): UpsertNomineeCommand {
    let _model: Nominee = { ...this.nomineeDto } as Nominee;
    _model.deleted = true;
    return { nominee: _model };
  }

  onDelete() {
    this.sweetAlertService.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const _command = this.prepareDelete();

        this.nomineeControllerService.upsertNomineePost(_command).subscribe(
          () => {
            this.isSubmitting = false;
            this.sweetAlertService.successMessage("delete");
            this.router.navigateByUrl("/user-profile/profile/nominee/list"); // Redirect to list page
          },
          (error) => {
            this.isSubmitting = false;

            this.sweetAlertService.errorMessage(
              "delete",
              error?.error?.message,
            );
          },
        );
      } else {
        this.isSubmitting = false;
      }
    });
  }
}
