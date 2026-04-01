import { Component, OnInit, TemplateRef, ViewChild } from "@angular/core";
import { ActivatedRoute, RouterModule } from "@angular/router";
import { CommonModule, DatePipe } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { NgbModal, NgbModalRef, NgbTooltip } from "@ng-bootstrap/ng-bootstrap";
import { TranslatePipe } from "@ngx-translate/core";
import { EInvitationControllerService } from "src/app/@services/gen/api/eInvitationController.service";
import { CardComponent } from "@views/pages/@shared/card/card/card.component";
import { CardContentComponent } from "@views/pages/@shared/card/card-content/card-content.component";
import { CardHeaderComponent } from "@views/pages/@shared/card/card-header/card-header.component";
import { BtnSpinnerComponent } from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import {
  EInvitation,
  EInvitationAuditDto,
  EInvitationOrganizerDto,
} from "@services/gen";
import Swal from "sweetalert2";

@Component({
  selector: "app-einvitation-detail",
  templateUrl: "./einvitation-detail.component.html",
  styleUrls: ["./einvitation-detail.component.scss"],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TranslatePipe,
    DatePipe,
    CardComponent,
    CardContentComponent,
    CardHeaderComponent,
    BtnSpinnerComponent,
    NgbTooltip,
  ],
})
export class EInvitationDetailComponent implements OnInit {
  @ViewChild("actionModal") actionModal!: TemplateRef<any>;

  invitation: EInvitation | null = null;
  loading = false;
  error: string | null = null;
  audits: EInvitationAuditDto[] = [];
  auditLoading = false;
  auditError: string | null = null;
  customOrganizerName: string = "";

  actionType:
    | "approve1"
    | "approve2"
    | "reject1"
    | "reject2"
    | "reschedule"
    | "cancel"
    | "cancel1"
    | null = null;
  actionNote = "";
  actionLoading = false;
  actionError: string | null = null;
  actionSuccess = false;
  updateSuccess = false;
  updateError: string | null = null;
  regenerateSuccess = false;

  availableAudiences = [
    { value: "PEGAWAI", label: "Pegawai" },
    { value: "PEGAWAI_KADET", label: "Pegawai Kadet" },
    { value: "ANGGOTA_LLP", label: "Anggota LLP" },
    { value: "PERAJURIT_MUDA", label: "Perajurit Muda" },
    { value: "BAKAL_PESARA_PEGAWAI", label: "Bakal Pesara Pegawai" },
    { value: "BAKAL_PESARA_LLP", label: "Bakal Pesara LLP" },
  ];

  organizers: EInvitationOrganizerDto[] = [];
  organizerLoading = false;
  organizerError: string | null = null;
  isLainLain: boolean = false;

  private modalRef: NgbModalRef | null = null;

  constructor(
    private route: ActivatedRoute,
    private invitationService: EInvitationControllerService,
    private modalService: NgbModal,
  ) {}

  ngOnInit() {
    this.loadDetail();
    this.loadAudits();
    this.loadOrganizers();
  }

  loadDetail() {
    this.loading = true;
    this.error = null;
    const id = this.route.snapshot.paramMap.get("id");
    if (!id) {
      this.error = "ID jemputan tidak ditemui.";
      this.loading = false;
      return;
    }
    this.invitationService.getEInvitationByIdGet(Number(id)).subscribe({
      next: (res) => {
        this.invitation = res;

        if (res.organizer) {
          this.isLainLain = res.organizer.name === 'Lain-Lain';
        }

        if (this.invitation.customOrganizerName) {
          this.customOrganizerName = this.invitation.customOrganizerName; // null
        }

        this.loading = false;
      },
      error: () => {
        this.error = "Gagal memuat maklumat jemputan.";
        this.loading = false;
      },
    });
  }

  updateInvitation(): void {
    if (!this.invitation) return;
    this.updateSuccess = false;
    this.updateError = null;
    this.loading = true;

    const audiencesArray = this.invitation.audiences
      ? Array.from(this.invitation.audiences as any)
      : [];


    const updatedInvitation: any = {
      id: this.invitation.id,
      referenceNo: this.invitation.referenceNo,
      status: this.invitation.status,
      eventName: this.invitation.eventName,
      organizer: this.invitation.organizer,
      customOrganizerName: this.customOrganizerName,
      programType: this.invitation.programType,
      venue: this.invitation.venue,
      numberOfAttendance: this.invitation.numberOfAttendance,
      startDate: this.invitation.startDate,
      endDate: this.invitation.endDate,
      audiences: audiencesArray,
      fileUrl: this.invitation.fileUrl,
      name: this.invitation.name,
      militaryNo: this.invitation.militaryNo,
      nricNo: this.invitation.nricNo,
      rank: this.invitation.rank,
      salutation: this.invitation.salutation,
      email: this.invitation.email,
      phoneNo: this.invitation.phoneNo,
      position: this.invitation.position,
    };


    this.invitationService
      .upsertEInvitationPost({
        eInvitation: updatedInvitation,
      })
      .subscribe({
        next: () => {
          this.updateSuccess = true;
          this.loading = false;
          this.loadDetail();
        },
        error: (err) => {
          this.updateError = err?.error?.message || "Gagal kemaskini jemputan.";
          this.loading = false;
        },
      });
  }

  loadAudits() {
    this.auditLoading = true;
    this.auditError = null;
    const id = this.route.snapshot.paramMap.get("id");
    if (!id) return;
    this.invitationService.getAuditTrailGet(Number(id)).subscribe({
      next: (res) => {
        this.audits = res || [];
        this.auditLoading = false;
      },
      error: () => {
        this.auditError = "Gagal memuat log tindakan.";
        this.auditLoading = false;
      },
    });
  }

  loadOrganizers() {
    this.organizerLoading = true;
    this.organizerError = null;

    this.invitationService.getOrganizersGet().subscribe({
      next: (data) => {
        this.organizers = data;
        this.organizerLoading = false;
      },
      error: (err) => {
        this.organizerError = "Gagal memuat senarai penganjur.";
        this.organizerLoading = false;
      },
    });
  }

  approve1() {
    if (!this.isLetterGenerated()) {
      Swal.fire(
        "Surat Jemputan Belum Dijana",
        "Sila jana surat jemputan sebelum menerima permohonan ini.",
        "error",
      ).then((r) => {
        return;
      });

      return;
    }

    this.openActionModal("approve1");
  }

  approve2() {
    if (!this.isLetterGenerated()) {
      Swal.fire(
        "Surat Jemputan Belum Dijana",
        "Sila jana surat jemputan sebelum menerima permohonan ini.",
        "error",
      ).then((r) => {
        return;
      });

      return;
    }

    this.openActionModal("approve2");
  }

  reject1() {
    this.openActionModal("reject1");
  }

  reject2() {
    this.openActionModal("reject2");
  }

  reschedule() {
    this.openActionModal("reschedule");
  }

  cancel() {
    this.openActionModal("cancel");
  }

  cancel1() {
    this.openActionModal("cancel1");
  }

  regenerateLetter() {
    if (!this.invitation?.id) return;

    this.loading = true;
    this.error = null;
    this.regenerateSuccess = false;

    this.invitationService
      .regenerateLetterPost({
        invitationId: this.invitation.id,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.loadDetail();
          this.regenerateSuccess = true;
          setTimeout(() => {
            this.regenerateSuccess = false;
          }, 5000);
        },
        error: (err) => {
          this.error =
            err?.error?.message || "Gagal menjana semula surat jemputan.";
          this.loading = false;
        },
      });
  }

  openActionModal(
    action:
      | "approve1"
      | "approve2"
      | "reject1"
      | "reject2"
      | "reschedule"
      | "cancel"
      | "cancel1",
  ) {
    this.actionType = action;
    this.actionNote = "";
    this.actionError = null;
    this.actionSuccess = false;
    this.actionLoading = false;

    this.modalRef = this.modalService.open(this.actionModal, {
      size: "md",
      backdrop: "static",
      keyboard: false,
    });
  }

  submitAction() {
    if (!this.invitation || !this.actionType) return;

    if (!this.actionNote.trim()) {
      this.actionError = "Sila masukkan catatan.";
      return;
    }

    this.actionLoading = true;
    this.actionError = null;
    this.actionSuccess = false;

    const id = this.invitation.id;

    switch (this.actionType) {
      case "approve1":
        this.invitationService
          .approver1ApprovePost({
            invitationId: id,
            note: this.actionNote,
          })
          .subscribe({
            next: () => this.handleActionSuccess(),
            error: () => this.handleActionError(),
          });
        break;
      case "approve2":
        this.invitationService
          .approver2ApprovePost({
            invitationId: id,
            note: this.actionNote,
          })
          .subscribe({
            next: () => this.handleActionSuccess(),
            error: () => this.handleActionError(),
          });
        break;
      case "reject1":
        this.invitationService
          .approver1RejectPost({
            invitationId: id,
            rejectionReason: this.actionNote,
          })
          .subscribe({
            next: () => this.handleActionSuccess(),
            error: () => this.handleActionError(),
          });
        break;
      case "reject2":
        this.invitationService
          .approver2RejectPost({
            invitationId: id,
            rejectionReason: this.actionNote,
          })
          .subscribe({
            next: () => this.handleActionSuccess(),
            error: () => this.handleActionError(),
          });
        break;
      case "reschedule":
        this.invitationService
          .approver2QueryPost({
            invitationId: id,
            note: this.actionNote,
          })
          .subscribe({
            next: () => this.handleActionSuccess(),
            error: () => this.handleActionError(),
          });
        break;
      case "cancel":
        this.invitationService
          .approver2CancelPost({
            invitationId: id,
            cancellationReason: this.actionNote,
          })
          .subscribe({
            next: () => this.handleActionSuccess(),
            error: () => this.handleActionError(),
          });
        break;
      case "cancel1":
        this.invitationService
          .approver1CancelPost({
            invitationId: id,
            cancellationReason: this.actionNote,
          })
          .subscribe({
            next: () => this.handleActionSuccess(),
            error: () => this.handleActionError(),
          });
        break;
    }
  }

  private handleActionSuccess() {
    this.actionSuccess = true;
    this.actionLoading = false;
    setTimeout(() => {
      this.modalRef?.close();
      this.loadDetail();
      this.loadAudits();
    }, 1500);
  }

  private handleActionError() {
    this.actionError = "Gagal melakukan tindakan. Sila cuba lagi.";
    this.actionLoading = false;
  }

  closeModal() {
    this.modalRef?.dismiss();
  }

  getStatusBadgeClass(status: string | undefined): string {
    if (!status) return "bg-secondary";
    switch (status) {
      case "PENDING_APPROVER_1":
        return "bg-warning";
      case "PENDING_APPROVER_2":
        return "bg-info";
      case "APPROVED":
        return "bg-success";
      case "COMPLETED":
        return "bg-success";
      case "REJECTED":
        return "bg-danger";
      case "CANCELLED":
        return "bg-dark";
      default:
        return "bg-secondary";
    }
  }

  getStatusLabel(status: string | undefined): string {
    if (!status) return "Tidak Diketahui";
    switch (status) {
      case "PENDING_APPROVER_1":
        return "Menunggu Kelulusan 1";
      case "PENDING_APPROVER_2":
        return "Menunggu Kelulusan 2";
      case "APPROVED":
        return "Diluluskan";
      case "COMPLETED":
        return "Selesai";
      case "REJECTED":
        return "Ditolak";
      case "CANCELLED":
        return "Dibatalkan";
      default:
        return "Tidak Diketahui";
    }
  }

  getAuditActionLabel(action: string | undefined): string {
    if (!action) return "Tidak Diketahui";
    switch (action) {
      case "APPROVED":
        return "Diluluskan";
      case "REJECTED":
        return "Ditolak";
      case "QUERIED":
        return "Perubahan";
      case "RESCHEDULED":
        return "Perubahan";
      case "CANCELLED":
        return "Dibatalkan";
      default:
        return "Tidak Diketahui";
    }
  }

  getAuditActionBadgeClass(action: string | undefined): string {
    if (!action) return "bg-secondary";
    switch (action) {
      case "APPROVED":
        return "bg-success";
      case "REJECTED":
        return "bg-danger";
      case "QUERIED":
        return "bg-warning";
      default:
        return "bg-secondary";
    }
  }

  getAuditApproverLevel(level: string | undefined): string {
    if (!level) return "Tidak Diketahui";
    switch (level) {
      case "APPROVER_1":
        return "Approver 1";
      case "APPROVER_2":
        return "Approver 2";
      default:
        return "Tidak Diketahui";
    }
  }

  getAudiencesArray(): string[] {
    if (!this.invitation?.audiences) return [];

    const audiences = Array.isArray(this.invitation.audiences)
      ? this.invitation.audiences
      : Array.from(this.invitation.audiences as any);

    return audiences.map((a) => a.replace(/_/g, " "));
  }

  isApprover1Editable(): boolean {
    return this.invitation && this.invitation.status === "PENDING_APPROVER_1";
  }

  get startDateInput(): string {
    if (!this.invitation?.startDate) return "";
    const d = new Date(this.invitation.startDate);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  set startDateInput(val: string) {
    if (this.invitation && val) {
      const localDate = new Date(val);
      this.invitation.startDate = localDate.toISOString();
    } else if (this.invitation) {
      this.invitation.startDate = "";
    }
  }

  get endDateInput(): string {
    if (!this.invitation?.endDate) return "";
    const d = new Date(this.invitation.endDate);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  set endDateInput(val: string) {
    if (this.invitation && val) {
      const localDate = new Date(val);
      this.invitation.endDate = localDate.toISOString();
    } else if (this.invitation) {
      this.invitation.endDate = "";
    }
  }

  isAudienceSelected(audienceValue: string): boolean {
    if (!this.invitation?.audiences) return false;
    const audiencesArray = Array.from(this.invitation.audiences as any);
    return audiencesArray.includes(audienceValue);
  }

  toggleAudience(audienceValue: string): void {
    if (!this.invitation) return;

    const audiencesArray = this.invitation.audiences
      ? Array.from(this.invitation.audiences as any)
      : [];

    const index = audiencesArray.indexOf(audienceValue);
    if (index > -1) {
      audiencesArray.splice(index, 1);
    } else {
      audiencesArray.push(audienceValue);
    }

    this.invitation.audiences = new Set(
      audiencesArray,
    ) as Set<EInvitation.AudiencesEnum>;
  }

  isLetterGenerated() {
    return !!this.invitation.letterFileUrl;
  }

  onOrganizerChange(id: number) {
    let organizerDto = this.organizers.find(x => x.id === id);
    this.isLainLain = organizerDto.name === 'Lain-Lain';

    if (this.isLainLain) {
      this.invitation!.customOrganizerName = this.customOrganizerName;
    } else {
      this.invitation!.customOrganizerName = "";
      this.customOrganizerName = "";
    }
  }

  protected readonly EInvitation = EInvitation;
}

