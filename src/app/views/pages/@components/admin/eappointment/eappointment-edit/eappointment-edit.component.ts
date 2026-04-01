import { Component, OnInit } from "@angular/core";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import {
  DatePipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
  TitleCasePipe,
} from "@angular/common";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { HttpClient } from "@angular/common/http";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { DragDropModule } from "@angular/cdk/drag-drop";
import {
  EAppointmentControllerService,
  EAppointmentDto,
  GetPagedPointOfInterestQuery,
  PointOfInterestControllerService,
  PointOfInterestDto,
  UpsertEAppointmentCommand,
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
import { NgbAlert } from "@ng-bootstrap/ng-bootstrap";
import { TrackerComponent } from "@views/pages/@shared/tracker/tracker.component";
import { TrackerStep } from "@views/pages/@shared/tracker/tracker.model";
import Swal from "sweetalert2";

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
    NgSwitchCase,
    NgbAlert,
    NgSwitch,
    RouterLink,
    TrackerComponent,
  ],
  templateUrl: "./eappointment-edit.component.html",
  styleUrl: "./eappointment-edit.component.scss",
})
export class EappointmentEditComponent implements OnInit {
  eappointmentDto: EAppointmentDto;
  poiList: PointOfInterestDto[] = [];
  pointOfInterestId: number;
  id: number;
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  isConfirming: boolean = false;
  isRejecting: boolean = false;
  isComplete: boolean = false;
  isNoShow: boolean = false;
  isEditMode = false;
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

  steps: TrackerStep[] = [
    {
      key: "requested",
      label: "Dalam Proses",
      dateTime: null,
      status: "pending",
    },
    {
      key: "confirmed",
      label: "Disahkan / Ditolak",
      dateTime: null,
      status: "pending",
    },
    {
      key: "completed",
      label: "Hadir / Tidak Hadir",
      dateTime: null,
      status: "pending",
    },
  ];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private alertService: SweetAlertService,
    protected httpClient: HttpClient,
    private as: EAppointmentControllerService,
    private tl: TranslateService,
    private pois: PointOfInterestControllerService,
    protected langService: LangService,
  ) {}

  ngOnInit(): void {
    this.getPointOfInterestList();
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? params["id"] : null;
      if (this.id) {
        this.isEditMode = true;
        this.getEAppointment();
      } else {
        this.initEAppointment();
      }
    });
  }

  initEAppointment() {
    this.eappointmentDto = {} as EAppointmentDto;

    this.initTracker();
  }

  getPointOfInterestList() {
    const command = {
      pageRequest: {
        page: 0,
        size: 100,
        orders: [{ property: "id", direction: "ASC" }],
      },
    } as GetPagedPointOfInterestQuery;

    this.pois.getPagedPointOfInterestPost(command).subscribe((res) => {
      this.poiList = res.content;
    });
  }

  getPoiById(pointOfInterestId) {
    return this.poiList.find((x) => x.id === +pointOfInterestId);
  }

  getEAppointment() {
    this.isLoading = true;
    this.as.getEAppointmentByIdGet(this.id).subscribe(
      (res) => {
        this.eappointmentDto = res;
        this.pointOfInterestId = res.pointOfInterest.id;
        this.isLoading = false;
        this.initTracker();
      },
      (error) => {
        this.isLoading = false;
        console.log(error);
        this.alertService.errorMessage(
          "update",
          this.tl.instant("common.errorUUIDNotValid"),
          "Error",
        );

        this.router.navigateByUrl("/admin/eAppointment/list");
      },
    );
  }

  private applyTrackerLabels() {
    const status = (this.eappointmentDto?.status || "").toUpperCase();

    // default labels
    const defaults: Record<TrackerStep["key"], string> = {
      requested: "Dalam Proses",
      confirmed: "Disahkan / Ditolak",
      completed: "Hadir / Tidak Hadir",
    };

    // start from defaults
    this.steps = this.steps.map((s) => ({ ...s, label: defaults[s.key] }));

    // Step 1 (Requested)
    if (this.eappointmentDto?.requestedTime) {
      this.steps = this.steps.map((s) =>
        s.key === "requested" ? { ...s, label: "Dalam Proses" } : s,
      );
    }

    // Step 2 (Confirmed/Rejected)
    if (this.eappointmentDto?.confirmedTime) {
      // if final is REJECTED, show Ditolak; otherwise Disahkan
      const label2 = status === "REJECTED" ? "Ditolak" : "Disahkan";
      this.steps = this.steps.map((s) =>
        s.key === "confirmed" ? { ...s, label: label2 } : s,
      );
    } else {
      // no confirmedTime yet, but if already rejected (some systems reject without confirmTime)
      if (status === "REJECTED") {
        this.steps = this.steps.map((s) =>
          s.key === "confirmed" ? { ...s, label: "Ditolak" } : s,
        );
      }
    }

    // Step 3 (Completed/No Show)
    if (this.eappointmentDto?.completedTime) {
      const label3 = status === "NO_SHOW" ? "Tidak Hadir" : "Hadir";
      this.steps = this.steps.map((s) =>
        s.key === "completed" ? { ...s, label: label3 } : s,
      );
    } else {
      // if final status already indicates NO_SHOW/COMPLETED but completedTime missing, still show correct label
      if (status === "NO_SHOW") {
        this.steps = this.steps.map((s) =>
          s.key === "completed" ? { ...s, label: "Tidak Hadir" } : s,
        );
      } else if (status === "COMPLETED") {
        this.steps = this.steps.map((s) =>
          s.key === "completed" ? { ...s, label: "Hadir" } : s,
        );
      }
    }
  }

  initTracker() {
    // reset default labels first (important when reloading)
    const defaultLabels: Record<TrackerStep["key"], string> = {
      requested: "Dalam Proses",
      confirmed: "Disahkan / Ditolak",
      completed: "Hadir / Tidak Hadir",
    };

    this.steps = this.steps.map((s) => ({ ...s, label: defaultLabels[s.key] }));

    // decide progress key (same as your logic)
    let tempStatus: string;

    if (this.eappointmentDto.status === "PENDING") {
      tempStatus = "REQUESTED";
    } else if (
      this.eappointmentDto.status === "CONFIRMED" ||
      this.eappointmentDto.status === "REJECTED"
    ) {
      tempStatus = "CONFIRMED";
    } else if (
      this.eappointmentDto.status === "COMPLETED" ||
      this.eappointmentDto.status === "NO_SHOW"
    ) {
      tempStatus = "COMPLETED";
    }

    const dateMap = {
      requested: this.eappointmentDto.requestedTime,
      confirmed: this.eappointmentDto.confirmedTime,
      completed: this.eappointmentDto.completedTime,
    };

    // ✅ update status dot/line
    this.updateTracker(tempStatus, dateMap);

    this.applyTrackerLabels();
  }

  private getTrackerLabelOverride(
    status?: string,
  ): Partial<Record<TrackerStep["key"], string>> {
    const s = (status || "").toUpperCase();

    switch (s) {
      case "PENDING":
        return { requested: "Dalam Proses" };

      case "CONFIRMED":
        return { confirmed: "Disahkan" }; // ✅ show only "Sahkan"

      case "REJECTED":
        return { confirmed: "Ditolak" };

      case "COMPLETED":
        return { completed: "Hadir" };

      case "NO_SHOW":
        return { completed: "Tidak Hadir" };

      default:
        return {};
    }
  }

  updateTracker(status: string, dateMap?: any) {
    const order: Array<TrackerStep["key"]> = [
      "requested",
      "confirmed",
      "completed",
    ];

    // Normalize/convert backend status -> tracker key
    const statusKey: TrackerStep["key"] = (() => {
      if (!status) return "requested";

      const upper = status.toUpperCase();

      switch (upper) {
        case "REQUESTED":
          return "requested";
        case "CONFIRMED":
          return "confirmed";
        case "COMPLETED":
        case "COMPLETED_ATTENDED":
        case "COMPLETED_NOT_ATTENDED":
          return "completed";
        default:
          // if backend already uses "requested"/"confirmed"/"completed"
          if (order.includes(status as TrackerStep["key"])) {
            return status as TrackerStep["key"];
          }
          return "requested";
      }
    })();

    const activeIndex = order.indexOf(statusKey);

    this.steps = this.steps.map((step) => {
      // assign datetime if backend provides any
      if (dateMap?.[step.key]) {
        step = { ...step, dateTime: dateMap[step.key] };
      }

      const stepIndex = order.indexOf(step.key);

      let trackerStatus: "done" | "current" | "pending" = "pending";

      if (activeIndex === -1) {
        // fallback if something went wrong: use dates only
        if (step.dateTime) {
          trackerStatus = "done";
        }
      } else if (stepIndex < activeIndex) {
        trackerStatus = "done";
      } else if (stepIndex === activeIndex) {
        trackerStatus = "current";
      } else {
        trackerStatus = "pending";
      }

      return {
        ...step,
        status: trackerStatus,
      };
    });
  }

  prepare(): UpsertEAppointmentCommand {
    let _model: EAppointmentDto = {
      ...this.eappointmentDto,
    } as EAppointmentDto;

    return { eappointment: _model };
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) return;

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    this.alertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const _command = this.prepare();

        this.as.upsertEAppointmentPost(_command).subscribe(
          (res) => {
            this.eappointmentDto = res;

            this.getEAppointment();

            this.isSubmitting = false;
            this.alertService.successMessage(
              this.isEditMode ? "update" : "create",
            );
            this.router.navigateByUrl(
              "/admin/eappointment/edit?id=" + this.eappointmentDto.id,
            );
          },
          (error) => {
            this.isSubmitting = false;
            this.alertService.errorMessage(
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
    this.router.navigateByUrl("/admin/eappointment");
  }

  protected readonly UserDto = UserDto;
  protected readonly EAppointmentDto = EAppointmentDto;

  confirmAppointment() {
    this.alertService.confirmAppointment().then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        this.isComplete = true;

        this.as
          .confirmEAppointmentPost({ eappointmentId: this.eappointmentDto.id })
          .subscribe(
            (res) => {
              this.eappointmentDto = res;
              this.isComplete = false;
              this.isSubmitting = false;

              this.getEAppointment();

              this.alertService.successMessage("create");
              this.router.navigateByUrl(
                "/admin/eappointment/edit?id=" + this.eappointmentDto.id,
              );
            },
            (error) => {
              this.isComplete = false;
              this.isSubmitting = false;
              this.alertService.errorMessage("create", error?.error?.message);
            },
          );
      } else {
        this.isSubmitting = false;
        this.isComplete = false;
      }
    });
  }

  rejectAppointment() {
    this.alertService.rejectAppointment().then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        this.as
          .rejectedEAppointmentPost({
            eappointmentId: this.eappointmentDto.id,
            remarks: result.value,
          })
          .subscribe(
            (res) => {
              this.eappointmentDto = res;

              this.getEAppointment();

              this.isSubmitting = false;
              this.alertService.successMessage("create");
              this.router.navigateByUrl(
                "/admin/eappointment/edit?id=" + this.eappointmentDto.id,
              );
            },
            (error) => {
              this.isSubmitting = false;
              this.alertService.errorMessage("create", error?.error?.message);
            },
          );
      } else {
        this.isSubmitting = false;
      }
    });
  }

  private parseDateOnly(dateStr?: string): Date | null {
    if (!dateStr) return null;

    // common backend format: "YYYY-MM-DD"
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split("-").map(Number);
      return new Date(y, m - 1, d); // local date
    }

    // ISO datetime: "YYYY-MM-DDTHH:mm:ss..."
    const dt = new Date(dateStr);
    return isNaN(dt.getTime()) ? null : dt;
  }

  private parseLocalTime(t: any): { h: number; m: number; s: number } | null {
    if (!t) return null;

    // if generated as string "HH:mm" / "HH:mm:ss"
    if (typeof t === "string") {
      const parts = t.split(":").map((x) => Number(x));
      if (parts.some((n) => Number.isNaN(n))) return null;
      return { h: parts[0] ?? 0, m: parts[1] ?? 0, s: parts[2] ?? 0 };
    }

    // if generated as object { hour, minute, second }
    if (typeof t === "object") {
      const h = Number(t.hour ?? 0);
      const m = Number(t.minute ?? 0);
      const s = Number(t.second ?? 0);
      if ([h, m, s].some((n) => Number.isNaN(n))) return null;
      return { h, m, s };
    }

    return null;
  }

  private buildAppointmentEndDateTime(): Date | null {
    const dateBase = this.parseDateOnly(this.eappointmentDto?.appointmentDate);
    if (!dateBase) return null;

    const endTime = this.parseLocalTime(
      this.eappointmentDto?.eappointmentTimeslotDto?.endTime,
    );
    // if no endTime, fallback to startTime, if still none then compare date-only
    const startTime = this.parseLocalTime(
      this.eappointmentDto?.eappointmentTimeslotDto?.startTime,
    );

    const t = startTime ?? endTime;
    if (!t) {
      // date-only fallback (end of day)
      return new Date(
        dateBase.getFullYear(),
        dateBase.getMonth(),
        dateBase.getDate(),
        23,
        59,
        59,
      );
    }

    return new Date(
      dateBase.getFullYear(),
      dateBase.getMonth(),
      dateBase.getDate(),
      t.h,
      t.m,
      t.s,
    );
  }

  checkAppointmentDate(): boolean {
    const startAt = this.buildAppointmentEndDateTime();

    if (!startAt) {
      Swal.fire({
        icon: "error",
        title: "Tarikh/Masa temu janji tidak sah",
        text: "Sila semak tarikh dan slot masa temu janji sebelum meneruskan.",
        confirmButtonColor: "#2e378e",
      });
      return false;
    }

    const now = new Date();
    if (now < startAt) {
      Swal.fire({
        icon: "warning",
        title: "Tarikh/Masa janji temu belum tiba",
        text: "Anda hanya boleh tanda 'Hadir/Tidak Hadir' selepas semasa janji temu.",
        confirmButtonText: "OK",
        confirmButtonColor: "#2e378e",
      });
      return false;
    }

    return true;
  }

  completeAppointment() {
    // ✅ IMPORTANT: stop here if not allowed
    if (!this.checkAppointmentDate()) return;

    this.alertService.confirmCompletedAppointment().then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        this.as
          .completedEAppointmentPost({
            eappointmentId: this.eappointmentDto.id,
          })
          .subscribe(
            (res) => {
              this.eappointmentDto = res;

              this.getEAppointment();

              this.isSubmitting = false;
              this.alertService.successMessage("create");
              this.router.navigateByUrl(
                "/admin/eappointment/edit?id=" + this.eappointmentDto.id,
              );
            },
            (error) => {
              this.isSubmitting = false;
              this.alertService.errorMessage("create", error?.error?.message);
            },
          );
      } else {
        this.isSubmitting = false;
      }
    });
  }

  noShowAppointment() {
    // ✅ IMPORTANT: stop here if not allowed
    if (!this.checkAppointmentDate()) return;

    this.alertService.confirmNoShowAppointment().then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        this.isNoShow = true;

        this.as
          .noShowEAppointmentPost({
            eappointmentId: this.eappointmentDto.id,
          })
          .subscribe(
            (res) => {
              this.eappointmentDto = res;

              this.getEAppointment();

              this.isNoShow = false;
              this.isSubmitting = false;
              this.alertService.successMessage("create");
              this.router.navigateByUrl(
                "/admin/eappointment/edit?id=" + this.eappointmentDto.id,
              );
            },
            (error) => {
              this.isNoShow = false;
              this.isSubmitting = false;
              this.alertService.errorMessage("create", error?.error?.message);
            },
          );
      } else {
        this.isSubmitting = false;
      }
    });
  }
}
