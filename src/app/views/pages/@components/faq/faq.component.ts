import { Component, OnInit } from "@angular/core";
import {
  NgbAccordionModule,
  NgbDropdownModule,
} from "@ng-bootstrap/ng-bootstrap";
import { CategorisedFaqDto, FaqDto, FaqControllerService } from "@services/gen";
import { TranslatePipe } from "@ngx-translate/core";
import { NgForOf, NgIf } from "@angular/common";
import { LangService } from "@services/lang.service";
import { SpinnerComponent } from "@views/pages/@shared/spinner/spinner.component";

@Component({
  selector: "app-faq",
  standalone: true,
  imports: [
    NgbDropdownModule,
    TranslatePipe,
    NgIf,
    SpinnerComponent,
    NgForOf,
    NgbAccordionModule,
  ],
  styleUrl: "./faq.component.scss",
  templateUrl: "./faq.component.html",
})
export class FaqComponent implements OnInit {
  groupedFaqs: CategorisedFaqDto[] = [];
  isLoading = false;

  constructor(
    private fs: FaqControllerService,
    protected ls: LangService,
  ) {}

  ngOnInit() {
    this.getFaqList();
  }

  getFaqList() {
    this.isLoading = true;
    this.fs.getFaqListPost({
        platform: "PORTAL"
    }).subscribe(
      (res) => {
        this.groupedFaqs = res;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }
}
