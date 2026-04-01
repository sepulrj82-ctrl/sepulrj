import { Component } from "@angular/core";
import { ReactiveFormsModule } from "@angular/forms";
import { TranslatePipe } from "@ngx-translate/core";
import { CardComponent } from "../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../@shared/card/card-content/card-content.component";
import { CardHeaderComponent } from "../../../@shared/card/card-header/card-header.component";
import { BtnSpinnerComponent } from "../../../@shared/btn-spinner/btn-spinner.component";
import { CardFooterComponent } from "../../../@shared/card/card-footer/card-footer.component";
import { ActivatedRoute, Router } from "@angular/router";
import { UnitTrustControllerService } from "../../../../../@services/gen";
import { DatePipe, DecimalPipe, NgIf } from "@angular/common";

@Component({
  selector: "app-unit-trust-create",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslatePipe,
    CardComponent,
    CardContentComponent,
    CardHeaderComponent,
    BtnSpinnerComponent,
    CardFooterComponent,
    NgIf,
    DatePipe,
    DecimalPipe,
  ],
  templateUrl: "./unit-trust-view.component.html",
  styleUrl: "./unit-trust-view.component.scss",
})
export class UnitTrustViewComponent {
  id: number | null = null;
  isLoading: boolean = false;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private uts: UnitTrustControllerService,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? Number(params["id"]) : null;
      this.getDailyFundPrice();
    });
  }

  getDailyFundPrice() {
    this.isLoading = true;
  }

  onBack() {
    this.router.navigateByUrl("/unit-trust");
  }
}
