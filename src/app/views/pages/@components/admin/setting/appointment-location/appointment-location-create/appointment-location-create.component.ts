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
  EAppointmentDto,
  EAppointmentLocationControllerService,
  EAppointmentLocationDto,
  EAppointmentTimeslotControllerService,
  EAppointmentTimeslotDto,
  UpsertEAppointmentLocationCommand,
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

// ✅ ng-bootstrap nav
import { NgbNavModule } from "@ng-bootstrap/ng-bootstrap";

// ✅ SweetAlert2 toast + modal (you already use SweetAlertService too)
import Swal from "sweetalert2";

type DayKey =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

@Component({
  selector: "app-appointment-location",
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
    NgbNavModule, // ✅ add this
  ],
  templateUrl: "./appointment-location-create.component.html",
  styleUrl: "./appointment-location-create.component.scss",
})
export class AppointmentLocationCreateComponent implements OnInit {
  isLoading: boolean = false;
  isSubmitting: boolean = false;

  id: number;
  eAppointmentLocationDto: EAppointmentLocationDto;
  isEditMode = false;

  // ✅ Days for UI tabs
  days: Array<{ key: DayKey; label: string }> = [
    { key: "MONDAY", label: "Isnin" },
    { key: "TUESDAY", label: "Selasa" },
    { key: "WEDNESDAY", label: "Rabu" },
    { key: "THURSDAY", label: "Khamis" },
    { key: "FRIDAY", label: "Jumaat" },
    { key: "SATURDAY", label: "Sabtu" },
    { key: "SUNDAY", label: "Ahad" },
  ];

  activeDay: DayKey = "MONDAY";

  constructor(
    private service: EAppointmentLocationControllerService,
    private serviceTimesSlot: EAppointmentTimeslotControllerService,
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

  private ensureTimeslots() {
    if (!this.eAppointmentLocationDto) {
      this.eAppointmentLocationDto = {} as EAppointmentLocationDto;
    }
    if (!this.eAppointmentLocationDto.eappointmentTimeslotDto) {
      this.eAppointmentLocationDto.eappointmentTimeslotDto =
        [] as EAppointmentTimeslotDto[];
    }
  }

  initUser() {
    this.eAppointmentLocationDto = {} as EAppointmentLocationDto;
    this.eAppointmentLocationDto.eappointmentTimeslotDto =
      [] as EAppointmentTimeslotDto[]; // ✅ must be array
  }

  getPoi() {
    this.isLoading = true;
    this.service.getEAppointmentLocationByIdGet(this.id).subscribe(
      (res) => {
        this.eAppointmentLocationDto = res;
        this.ensureTimeslots();

        // ✅ default old data dayOfWeek
        this.eAppointmentLocationDto.eappointmentTimeslotDto.forEach(
          (s: any) => {
            if (!s.dayOfWeek) s.dayOfWeek = "MONDAY";
            if (s.available === undefined || s.available === null)
              s.available = true;
            if (s.active === undefined || s.active === null) s.active = true;
            if (s.isLunchBreak === undefined || s.isLunchBreak === null)
                s.isLunchBreak = false;
          },
        );

        const firstDayWithSlots = this.days.find(
          (d) => this.slotsByDay(d.key).length > 0,
        );
        this.activeDay = firstDayWithSlots?.key ?? "MONDAY";

        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
        console.log(error);
      },
    );
  }

  prepare(): UpsertEAppointmentLocationCommand {
    let _model: EAppointmentLocationDto = {
      ...this.eAppointmentLocationDto,
    } as EAppointmentLocationDto;
    return { eappointmentLocation: _model };
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) return;

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    this.sweetAlertService.confirmAction("update").then((result) => {
      if (!result.isConfirmed) {
        this.isSubmitting = false;
        return;
      }

      this.isSubmitting = true;
      const _command = this.prepare();

      this.service.upsertEAppointmentLocationPost(_command).subscribe(
        (res) => {
          this.ensureTimeslots();

          // ensure location id for new slots
          this.eAppointmentLocationDto.eappointmentTimeslotDto.forEach(
            (s: any) => {
              if (!s.eappointmentLocation)
                s.eappointmentLocation = { id: res.id };
              if (!s.eappointmentLocation.id)
                s.eappointmentLocation.id = res.id;
            },
          );

          const slotCommand = {
            eappointmentTimeslots:
              this.eAppointmentLocationDto.eappointmentTimeslotDto,
            locationId: res.id,
          };

          this.serviceTimesSlot
            .upsertAllEAppointmentTimeslotPost(slotCommand)
            .subscribe(
              () => {
                this.eAppointmentLocationDto = res;
                this.getPoi();

                this.isSubmitting = false;
                this.sweetAlertService.successMessage(
                  this.isEditMode ? "update" : "create",
                );

                this.router.navigateByUrl(
                  "/admin/setting/appointment-location/create?id=" + res.id,
                );
              },
              (err) => {
                this.isSubmitting = false;
                this.sweetAlertService.errorMessage(
                  this.isEditMode ? "update" : "create",
                  err?.error?.message,
                );
              },
            );
        },
        (error) => {
          this.isSubmitting = false;
          this.sweetAlertService.errorMessage(
            this.isEditMode ? "update" : "create",
            error?.error?.message,
          );
        },
      );
    });
  }

  onBack() {
    this.router.navigateByUrl("/admin/setting/appointment-location");
  }

  // ---------------------------
  // ✅ Day helpers
  // ---------------------------
  slotsByDay(day: DayKey): EAppointmentTimeslotDto[] {
    this.ensureTimeslots();
    return (this.eAppointmentLocationDto.eappointmentTimeslotDto as any[])
      .filter((s) => s.dayOfWeek === day)
      .sort((a, b) =>
        ((a.startTime ?? "") + "").localeCompare((b.startTime ?? "") + ""),
      );
  }

  countSlots(day: DayKey): number {
    return this.slotsByDay(day).length;
  }

  trackByUuid = (_: number, item: any) =>
    item._uiId ??
    item.uuid ??
    item.id ??
    `${item.dayOfWeek}-${item.startTime}-${item.endTime}`;

  // ---------------------------
  // ✅ Scroll + Toast helpers
  // ---------------------------
  getSlotRowId(slot: EAppointmentTimeslotDto): string {
    const s: any = slot as any;
    const key =
      s._uiId ??
      s.uuid ??
      slot.id ??
      `${s.dayOfWeek}-${slot.startTime}-${slot.endTime}`;
    return `slot-${key}`;
  }

  private toastSuccess(title: string) {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title,
      showConfirmButton: false,
      timer: 1400,
      timerProgressBar: true,
    });
  }

  private scrollToSlot(slot: EAppointmentTimeslotDto) {
    const id = this.getSlotRowId(slot);
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        const input = el.querySelector("input") as HTMLInputElement | null;
        input?.focus();
      }
    }, 0);
  }

  // ---------------------------
  // ✅ Add slot (always bottom)
  // ---------------------------
  private toMinutes(t: any): number | null {
    if (!t) return null;
    const [hh, mm] = (t + "").split(":").map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
    return hh * 60 + mm;
  }

  private toHHmm(mins: number): string {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  addTimeslot(day: DayKey = this.activeDay) {
    this.ensureTimeslots();
    const list = this.eAppointmentLocationDto.eappointmentTimeslotDto as any[];

    const daySlots = list.filter((s) => s.dayOfWeek === day);
    const lastEnd = daySlots
      .map((s) => this.toMinutes(s.endTime))
      .filter((x) => x !== null)
      .sort((a, b) => (a as number) - (b as number))
      .at(-1) as number | undefined;

    const startMins = lastEnd ?? 9 * 60; // default 09:00
    const endMins = startMins + 30;

    const temp: any = {} as EAppointmentTimeslotDto;
    temp.eappointmentLocation = { id: this.eAppointmentLocationDto.id };
    temp.dayOfWeek = day;
    temp._uiId = `${Date.now()}-${Math.random().toString(16).slice(2)}`; // for scroll id

    temp.startTime = this.toHHmm(startMins);
    temp.endTime = this.toHHmm(endMins);
    temp.active = true;
    temp.available = true;
    temp.isLunchBreak = false;

    // ✅ push to bottom
    this.eAppointmentLocationDto.eappointmentTimeslotDto.push(temp);

    this.activeDay = day;

    this.toastSuccess("Timeslot ditambah");
    this.scrollToSlot(temp);
  }

  // ✅ wrappers (match your HTML function names)
  addTimeSlot(day: DayKey = this.activeDay) {
    this.addTimeslot(day);
  }

  // ---------------------------
  // ✅ Remove slot (delete DB if has id, else just remove local)
  // ---------------------------
  removeTimeslotByRef(slot: EAppointmentTimeslotDto) {
    this.ensureTimeslots();
    const list = this.eAppointmentLocationDto.eappointmentTimeslotDto;
    const idx = list.indexOf(slot);
    if (idx < 0) return;

    const available = (slot as any).available !== false;

    // unsaved -> remove local
    if (!slot.id) {
      list.splice(idx, 1);
      this.toastSuccess("Timeslot dibuang");
      return;
    }

    // booked -> block
    if (!available) return;

    this.sweetAlertService.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        this.serviceTimesSlot
          .deleteEAppointmentTimeslotPost(slot.id)
          .subscribe(() => {
            list.splice(idx, 1);
            this.toastSuccess("Timeslot dibuang");
          });
      }
    });
  }

  // ✅ wrapper for HTML: (click)="removeTimeSlot(slot)"
  removeTimeSlot(slot: EAppointmentTimeslotDto) {
    this.removeTimeslotByRef(slot);
  }

  // ---------------------------
  // ✅ Copy from day modal
  // ---------------------------
  copyFromDay(source: DayKey, target: DayKey = this.activeDay) {
    this.ensureTimeslots();
    const list: any[] = this.eAppointmentLocationDto
      .eappointmentTimeslotDto as any[];

    // remove target day slots that are unsaved & available (keep booked slots safe)
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i];
      if (s.dayOfWeek === target && s.available !== false && !s.id) {
        list.splice(i, 1);
      }
    }

    const sourceSlots = list.filter((s) => s.dayOfWeek === source);
    sourceSlots.forEach((s) => {
      list.push({
        eappointmentLocation: { id: this.eAppointmentLocationDto.id },
        dayOfWeek: target,
        _uiId: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        startTime: s.startTime,
        endTime: s.endTime,
        active: s.active ?? true,
        available: true,
          isLunchBreak: s.isLunchBreak ?? false,
      });
    });
  }

  async copyFromDayModal(target: DayKey) {
    const inputOptions: Record<string, string> = {};
    this.days.forEach((d) => (inputOptions[d.key] = d.label));

    const result = await Swal.fire({
      title: "Salin timeslot",
      text: "Pilih hari sumber untuk disalin ke hari semasa.",
      input: "select",
      inputOptions,
      inputValue: "MONDAY",
      showCancelButton: true,
      confirmButtonText: "Salin",
      cancelButtonText: "Batal",
    });

    if (result.isConfirmed && result.value) {
      const source = result.value as DayKey;
      this.copyFromDay(source, target);
      this.toastSuccess(`Disalin dari ${inputOptions[source]}`);
    }
  }

  protected readonly EAppointmentDto = EAppointmentDto;
}
