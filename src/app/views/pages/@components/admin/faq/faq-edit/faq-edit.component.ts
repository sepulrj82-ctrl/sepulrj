import { Component, OnInit } from "@angular/core";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import {
  DatePipe,
  NgClass,
  NgForOf,
  NgIf,
  TitleCasePipe,
} from "@angular/common";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { ActivatedRoute, Router } from "@angular/router";
import { HttpClient } from "@angular/common/http";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { DragDropModule } from "@angular/cdk/drag-drop";
import {
  FaqControllerService,
  FaqDto,
  FaqSubcategoryDto,
  GetPagedPointOfInterestQuery,
  PointOfInterestControllerService,
  PointOfInterestDto,
  UpsertFaqCommand,
  UserDto,
} from "../../../../../../@services/gen";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import {
  AngularEditorConfig,
  AngularEditorModule,
} from "@kolkov/angular-editor";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";
import { LangService } from "../../../../../../@services/lang.service";

@Component({
  selector: "app-faq-edit",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NgIf,
    TranslatePipe,
    FormsModule,
    NgClass,
    DatePipe,
    BtnSpinnerComponent,
    DragDropModule,
    CardComponent,
    CardContentComponent,
    CardHeaderComponent,
    CardFooterComponent,
    AngularEditorModule,
    BtnProcessComponent,
    NgForOf,
    TitleCasePipe,
  ],
  templateUrl: "./faq-edit.component.html",
  styleUrl: "./faq-edit.component.scss",
})
export class FaqEditComponent implements OnInit {
  faqDto: FaqDto;
  poiList: PointOfInterestDto[] = [];
  subcategoryList: FaqSubcategoryDto[] = [];

  pointOfInterestId: number | null = null;
  subcategoryId: number | null = null;

  id: number | null = null;
  isLoading = false;
  isSubmitting = false;
  isEditMode = false;
  isSubLoading = false;

  platformOptions = [
    { value: "BOTH", label: "Both" },
    { value: "MOBILE", label: "Mobile" },
    { value: "PORTAL", label: "Portal" },
  ];

  editorConfig: AngularEditorConfig = {
    editable: true,
    spellcheck: true,
    height: "200px",
    minHeight: "100px",
    maxHeight: "200px",
    width: "auto",
    minWidth: "0",
    translate: "yes",
    enableToolbar: true,
    showToolbar: true,
    placeholder: "Enter text here...",
    defaultParagraphSeparator: "",
    sanitize: false,
    toolbarPosition: "top",
    toolbarHiddenButtons: [
      ["fontSize"],
      [
        "undo",
        "redo",
        "strikeThrough",
        "subscript",
        "superscript",
        "indent",
        "outdent",
        "heading",
        "fontName",
      ],
      [
        "textColor",
        "backgroundColor",
        "customClasses",
        "insertImage",
        "insertVideo",
        "insertHorizontalRule",
        "removeFormat",
        "toggleEditorMode",
      ],
    ],
  };

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private alertService: SweetAlertService,
    protected httpClient: HttpClient,
    private fs: FaqControllerService,
    private tl: TranslateService,
    private pois: PointOfInterestControllerService,
    protected langService: LangService,
  ) {}

  ngOnInit(): void {
    this.getPointOfInterestList();

    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? +params["id"] : null;

      if (this.id) {
        this.isEditMode = true;
        this.getFaq(this.id);
      } else {
        this.initFaq();
      }
    });
  }

  initFaq() {
    this.faqDto = { displayPlatform: "BOTH" } as FaqDto;
    this.pointOfInterestId = null;
    this.subcategoryId = null;
    this.subcategoryList = [];
  }

  getPointOfInterestList() {
    const command = {
      type: "GENERAL",
      pageRequest: {
        page: 0,
        size: 100,
        orders: [{ property: "id", direction: "ASC" }],
      },
    } as GetPagedPointOfInterestQuery;

    this.pois
      .getPagedPointOfInterestPost(
        command,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe((res) => {
        this.poiList = res.content || [];
      });
  }

  getFaq(id: number) {
    this.isLoading = true;

    this.fs
      .getFaqByIdGet(
        id,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.faqDto = res;

          this.pointOfInterestId = res?.pointOfInterest?.id ?? null;
          this.subcategoryId = res?.subcategory?.id ?? null;

          if (this.pointOfInterestId) {
            this.loadSubcategories(this.pointOfInterestId, true);
          }

          this.isLoading = false;
        },
        () => {
          this.isLoading = false;
          this.alertService.errorMessage(
            "update",
            this.tl.instant("common.errorUUIDNotValid"),
            "Error",
          );
          this.router.navigateByUrl("/admin/faq");
        },
      );
  }

  onPoiChange() {
    this.subcategoryId = null;
    this.subcategoryList = [];

    if (!this.pointOfInterestId) return;
    this.loadSubcategories(this.pointOfInterestId, false);
  }

  loadSubcategories(poiId: number, keepSelected: boolean) {
    this.isSubLoading = true;

    this.fs
      .getFaqSubcategoriesByPoiIdGet(
        poiId,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.subcategoryList = res || [];

          if (!keepSelected) {
            this.subcategoryId = null;
          } else {
            const exists = this.subcategoryList.some(
              (x) => x.id === this.subcategoryId,
            );
            if (!exists) this.subcategoryId = null;
          }

          this.isSubLoading = false;
        },
        () => {
          this.subcategoryList = [];
          this.subcategoryId = null;
          this.isSubLoading = false;
        },
      );
  }

  prepare(): UpsertFaqCommand {
    const _model: FaqDto = { ...this.faqDto } as FaqDto;

    _model.pointOfInterest = this.pointOfInterestId
      ? ({ id: this.pointOfInterestId } as any)
      : null;
    _model.subcategory = this.subcategoryId
      ? ({ id: this.subcategoryId } as any)
      : null;

    return { faqDto: _model } as UpsertFaqCommand;
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) return;

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      return;
    }

    if (!this.pointOfInterestId || !this.subcategoryId) {
      this.alertService.errorMessage(
        this.isEditMode ? "update" : "create",
        this.tl.instant("common.isRequired"),
      );
      return;
    }

    this.alertService
      .confirmAction(this.isEditMode ? "update" : "create")
      .then((result) => {
        if (!result.isConfirmed) return;

        this.isSubmitting = true;
        const command = this.prepare();

        this.fs
          .upsertFaqPost(
            command,
            "body",
            false,
            // bypass the literal-type check
            { httpHeaderAccept: "application/json" as any },
          )
          .subscribe(
            (res) => {
              this.faqDto = res;
              this.isSubmitting = false;
              this.alertService.successMessage(
                this.isEditMode ? "update" : "create",
              );
              this.router.navigateByUrl("/admin/faq");
            },
            (error) => {
              this.isSubmitting = false;
              this.alertService.errorMessage(
                this.isEditMode ? "update" : "create",
                error?.error?.message,
              );
            },
          );
      });
  }

  onBack() {
    this.router.navigateByUrl("/admin/faq");
  }

  protected readonly UserDto = UserDto;
}
