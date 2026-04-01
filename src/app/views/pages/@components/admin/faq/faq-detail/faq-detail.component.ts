import { Component, OnInit } from "@angular/core";
import { CommonModule, DatePipe, NgIf } from "@angular/common";
import { ActivatedRoute, Router } from "@angular/router";
import { FaqControllerService, FaqDto } from "../../../../../../@services/gen";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { TranslateModule } from "@ngx-translate/core";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";

@Component({
    selector: "app-faq-detail",
    standalone: true,
    imports: [
        CommonModule,
        TranslateModule,
        CardComponent,
        CardHeaderComponent,
        CardContentComponent,
        CardFooterComponent,
        BtnProcessComponent,
        NgIf,
        DatePipe,
    ],
    templateUrl: "./faq-detail.component.html",
    styleUrls: ["./faq-detail.component.scss"],
})
export class FaqDetailComponent implements OnInit {
    faqData: FaqDto | null = null;
    faqId: string | null = null;
    isLoading: boolean = true;

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private fs: FaqControllerService,
        private sa: SweetAlertService
    ) {}

    ngOnInit(): void {
        this.route.paramMap.subscribe((params) => {
            const idParam = params.get("id");
            if (idParam) {
                this.faqId = idParam;
                this.getFaqDetails(this.faqId);
            } else {
                this.sa.errorMessage("error", "FAQ ID not found in route.");
                this.isLoading = false;
                this.goBack();
            }
        });
    }


    getFaqDetails(id: string): void {
        this.isLoading = true;


        const faqIdAsNumber = +id;

        // Semak jika penukaran berjaya (bukan NaN) dan bukan 0 (jika ID tidak boleh 0)
        if (isNaN(faqIdAsNumber)) {
            this.isLoading = false;
            this.sa.errorMessage("error", "Invalid ID format.", "Error");
            this.goBack();
            return;
        }

        this.fs.getFaqByIdGet(faqIdAsNumber).subscribe({
            next: (res) => {
                this.faqData = res;
                this.isLoading = false;
            },
            error: (error) => {
                this.sa.errorMessage("error", error?.error?.message || "Failed to fetch FAQ details.");
                this.isLoading = false;
                this.goBack();
            },
        });
    }


    goBack(): void {
        this.router.navigate(["/admin/faq"]);
    }

    goToEdit(): void {
        if (this.faqId) {
            this.router.navigate(["/admin/faq/edit", this.faqId]);
        }
    }
}