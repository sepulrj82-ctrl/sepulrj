import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { CommonModule, NgIf } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  ProfileCompletionTaskDto,
  ProfileCompletionVerifyTaskCommand,
  UserControllerService,
} from "@services/gen";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { SweetAlertService } from "@services/sweet-alert.service";
import { SpinnerComponent } from "../spinner/spinner.component";
import Swal from "sweetalert2";

type NewPensionStatusEnum = ProfileCompletionTaskDto.NewPensionStatusEnum;

interface FieldVerificationItem {
  verified: boolean | null;
  verifiedAt: string | null;
}

interface FieldVerification {
  version: string;
  verificationDate: string;
  profile: {
    militaryNo: FieldVerificationItem;
    name: FieldVerificationItem;
    nricNo: FieldVerificationItem;
  };
  service: {
    pensionStatus: FieldVerificationItem;
    serviceStartDate: FieldVerificationItem;
    serviceEndDate: FieldVerificationItem;
    serviceReckonableDate: FieldVerificationItem;
  };
}

@Component({
  selector: "app-profile-completion-modal",
  standalone: true,
  imports: [
    NgIf,
    FormsModule,
    TranslatePipe,
    CommonModule,
    SpinnerComponent,
  ],
  templateUrl: "./profile-completion-modal.component.html",
  styleUrls: ["./profile-completion-modal.component.scss"],
})
export class ProfileCompletionModalComponent implements OnInit {
  @Output() onClose = new EventEmitter<void>();
  @Input() militaryNo!: string;

  profileTask: ProfileCompletionTaskDto | null = null;
  allProfileTasks: ProfileCompletionTaskDto[] = [];
  isLoading = false;
  isSubmitting = false;
  profileVerifiedConfirmation: boolean | null = null;
  serviceVerifiedConfirmation: boolean | null = null;
  disclaimerAccepted = false;
  ProcessStatusEnum = ProfileCompletionTaskDto.ProcessStatusEnum;

  fieldVerification!: FieldVerification;
  profileProgress = { verified: 0, total: 3 };
  serviceProgress = { verified: 0, total: 4 };

  // Track fields already warned in this session to avoid duplicate popups
  private warnedFields: Set<string> = new Set<string>();

  constructor(
    private userControllerService: UserControllerService,
    private sweetAlertService: SweetAlertService,
    private translateService: TranslateService
  ) {}

  ngOnInit(): void {
    this.initializeFieldVerification();
    if (this.militaryNo) {
      this.loadProfileCompletionTask();
    }
  }

  initializeFieldVerification(): void {
    const now = new Date().toISOString();
    this.fieldVerification = {
      version: "1.0",
      verificationDate: now,
      profile: {
        militaryNo: { verified: null, verifiedAt: null },
        name: { verified: null, verifiedAt: null },
        nricNo: { verified: null, verifiedAt: null },
      },
      service: {
        pensionStatus: { verified: null, verifiedAt: null },
        serviceStartDate: { verified: null, verifiedAt: null },
        serviceEndDate: { verified: null, verifiedAt: null },
        serviceReckonableDate: { verified: null, verifiedAt: null },
      },
    };
  }

  // normalize & apply full parsed object (kept for selectTask or detailed view)
  private normalizeAndApplyFieldVerification(parsed: any): void {
    this.initializeFieldVerification();
    if (!parsed) {
      this.calculateProgress();
      return;
    }

    const get = (obj: any, key: string) => {
      if (!obj) return undefined;
      if (obj[key] !== undefined) return obj[key];
      if (obj.profile && obj.profile[key] !== undefined) return obj.profile[key];
      if (obj.service && obj.service[key] !== undefined) return obj.service[key];
      return undefined;
    };

    const normalize = (src: any) => {
      if (src == null) return { verified: null, verifiedAt: null };
      const v = (typeof src === "object" ? src.verified ?? src.value : src);
      const s = String(v).toLowerCase();
      if (v === true || s === "true" || s === "1") {
        const at = typeof src === "object" ? src.verifiedAt ?? new Date().toISOString() : new Date().toISOString();
        return { verified: true, verifiedAt: at };
      }
      return { verified: null, verifiedAt: null };
    };

    const profileKeys = ["militaryNo", "name", "nricNo"];
    const serviceKeys = ["pensionStatus", "serviceStartDate", "serviceEndDate", "serviceReckonableDate"];

    for (const k of profileKeys) {
      const raw = get(parsed, k);
      const out = normalize(raw);
      (this.fieldVerification.profile as any)[k].verified = out.verified;
      (this.fieldVerification.profile as any)[k].verifiedAt = out.verifiedAt;
    }
    for (const k of serviceKeys) {
      const raw = get(parsed, k);
      const out = normalize(raw);
      (this.fieldVerification.service as any)[k].verified = out.verified;
      (this.fieldVerification.service as any)[k].verifiedAt = out.verifiedAt;
    }

    this.calculateProgress();
  }

  // Called when user toggles a radio (Ya/Tidak)
  onFieldVerificationChange(section: "profile" | "service", field: string): void {
    const fieldItem = (this.fieldVerification[section] as any)[field] as FieldVerificationItem;
    fieldItem.verifiedAt = fieldItem.verified === true ? new Date().toISOString() : null;
    this.calculateProgress();

    // If user selected "Tidak" (false), check repeated No across history (including current)
    if (fieldItem.verified === false) {
      this.checkRepeatedNoAndAlert(section, field);
    }
  }

  // Count occurrences of false for a field across history (only parses fieldVerificationData)
  private countFalseInHistory(section: "profile" | "service", field: string): number {
    let count = 0;
    for (const t of this.allProfileTasks) {
      if (!t) continue;
      if (t.fieldVerificationData && t.fieldVerificationData !== "null") {
        try {
          const parsed = JSON.parse(t.fieldVerificationData);
          const v = this.extractFieldValueFromParsed(parsed, section, field);
          if (v === false) count++;
        } catch (e) {
          // ignore parse errors
        }
      }
    }
    return count;
  }

  // Show popup when user has chosen "Tidak" multiple times (counts history + current)
  private checkRepeatedNoAndAlert(section: "profile" | "service", field: string): void {
    const key = `${section}.${field}`;

    // Count how many times 'false' appears in history
    const previousFalseCount = this.countFalseInHistory(section, field);

    // Include current selection
    const totalFalseIncludingCurrent = previousFalseCount + 1;

    // Show popup if threshold reached and not already warned for this field in this session
    if (totalFalseIncludingCurrent >= 2 && !this.warnedFields.has(key)) {
      this.warnedFields.add(key);

      const fieldLabelKey = this.getTranslationKeyForField(section, field);
      const fieldLabel = this.translateService.instant(fieldLabelKey) || field;
      const msg = this.translateService.instant('profileCompletion.repeatedNoMessage', {
        count: totalFalseIncludingCurrent,
        field: fieldLabel
      }) || `Anda telah ${totalFalseIncludingCurrent} kali membuat pilihan Tidak untuk ${fieldLabel}.`;

      Swal.fire({
        icon: 'warning',
        title: this.translateService.instant('common.warning') || 'Amaran',
        text: msg,
        confirmButtonText: this.translateService.instant('common.ok') || 'OK',
        confirmButtonColor: '#f39c12'
      });
    }
  }

  private extractFieldValueFromParsed(parsed: any, section: "profile" | "service", field: string): boolean | null {
    try {
      if (!parsed) return null;
      if (parsed[section] && parsed[section][field] && typeof parsed[section][field].verified !== 'undefined') {
        const v = parsed[section][field].verified;
        if (v === true || String(v).toLowerCase() === 'true' || String(v) === '1') return true;
        if (v === false || String(v).toLowerCase() === 'false' || String(v) === '0') return false;
      }
    } catch (e) {
      console.warn('extractFieldValueFromParsed error', e);
    }
    return null;
  }

  private getTranslationKeyForField(section: "profile" | "service", field: string): string {
    const profileMap: any = {
      militaryNo: 'profileCompletion.militaryNo',
      name: 'profileCompletion.name',
      nricNo: 'profileCompletion.nricNo'
    };
    const serviceMap: any = {
      pensionStatus: 'profileCompletion.pensionStatus',
      serviceStartDate: 'profileCompletion.serviceStartDate',
      serviceEndDate: 'profileCompletion.serviceEndDate',
      serviceReckonableDate: 'profileCompletion.serviceReckonableDate'
    };

    return section === 'profile' ? (profileMap[field] || field) : (serviceMap[field] || field);
  }

  // Apply carry-forward 'Yes' from all history records
  private applyCarryForwardYesFromHistory(tasks: ProfileCompletionTaskDto[]): void {
    this.initializeFieldVerification();

    const profileKeys = ["militaryNo", "name", "nricNo"];
    const serviceKeys = ["pensionStatus", "serviceStartDate", "serviceEndDate", "serviceReckonableDate"];

    const profileTruths: Record<string, boolean> = { militaryNo: false, name: false, nricNo: false };
    const serviceTruths: Record<string, boolean> = { pensionStatus: false, serviceStartDate: false, serviceEndDate: false, serviceReckonableDate: false };

    for (const t of tasks) {
      if (!t) continue;
      if (t.fieldVerificationData && t.fieldVerificationData !== 'null') {
        try {
          const parsed = JSON.parse(t.fieldVerificationData);
          for (const k of profileKeys) {
            const v = this.extractFieldValueFromParsed(parsed, 'profile', k);
            if (v === true) profileTruths[k] = true;
          }
          for (const k of serviceKeys) {
            const v = this.extractFieldValueFromParsed(parsed, 'service', k);
            if (v === true) serviceTruths[k] = true;
          }
        } catch (e) {
          console.warn('Failed parse fieldVerificationData for task', t.id, e);
        }
      } else {
        // fallback: use profileVerified/serviceVerified flags
        if (t.profileVerified) {
          for (const k of profileKeys) profileTruths[k] = true;
        }
        if (t.serviceVerified) {
          for (const k of serviceKeys) serviceTruths[k] = true;
        }
      }
    }

    // apply only TRUE values
    for (const k of profileKeys) {
      if (profileTruths[k]) {
        (this.fieldVerification.profile as any)[k].verified = true;
        (this.fieldVerification.profile as any)[k].verifiedAt = new Date().toISOString();
      } else {
        (this.fieldVerification.profile as any)[k].verified = null;
        (this.fieldVerification.profile as any)[k].verifiedAt = null;
      }
    }
    for (const k of serviceKeys) {
      if (serviceTruths[k]) {
        (this.fieldVerification.service as any)[k].verified = true;
        (this.fieldVerification.service as any)[k].verifiedAt = new Date().toISOString();
      } else {
        (this.fieldVerification.service as any)[k].verified = null;
        (this.fieldVerification.service as any)[k].verifiedAt = null;
      }
    }

    this.calculateProgress();
    console.log('Carry-forward applied. profileTruths:', profileTruths, 'serviceTruths:', serviceTruths);
  }

  calculateProgress(): void {
    const profile = this.fieldVerification.profile;
    const profileVerified = [profile.militaryNo, profile.name, profile.nricNo].filter(
      (f) => f.verified === true
    ).length;
    this.profileProgress = { verified: profileVerified, total: 3 };

    const service = this.fieldVerification.service;
    const serviceVerified = [
      service.pensionStatus,
      service.serviceStartDate,
      service.serviceEndDate,
      service.serviceReckonableDate,
    ].filter((f) => f.verified === true).length;

    // Adjust total depending on pension status
    const serviceTotal = this.isNewPensionStatusUnknown() ? 3 : 4;
    this.serviceProgress = { verified: serviceVerified, total: serviceTotal };
  }

  isAllFieldsVerified(): boolean {
    const totalVerified = this.profileProgress.verified + this.serviceProgress.verified;
    const totalRequired = this.getTotalRequiredFields();
    return totalVerified === totalRequired;
  }

  private getTotalSelected(): number {
    let count = 0;

    if (this.fieldVerification?.profile) {
      if (this.fieldVerification.profile.militaryNo?.verified !== null) count++;
      if (this.fieldVerification.profile.name?.verified !== null) count++;
      if (this.fieldVerification.profile.nricNo?.verified !== null) count++;
    }

    if (this.fieldVerification?.service) {
      if (
        !this.isNewPensionStatusUnknown() &&
        this.fieldVerification.service.pensionStatus?.verified !== null
      ) {
        count++;
      }
      if (this.fieldVerification.service.serviceStartDate?.verified !== null) count++;
      if (this.fieldVerification.service.serviceEndDate?.verified !== null) count++;
      if (this.fieldVerification.service.serviceReckonableDate?.verified !== null) count++;
    }

    return count;
  }

  private getTotalRequiredFields(): number {
    let total = 3; // profile fields always required
    if (!this.isNewPensionStatusUnknown()) {
      total += 1; // pensionStatus if not UNKNOWN
    }
    total += 3; // other service dates
    return total;
  }

  loadProfileCompletionTask(): void {
    this.isLoading = true;
    this.userControllerService.getProfileCompletionTaskGet(this.militaryNo).subscribe({
      next: (resp) => {
        if (!resp) {
          this.isLoading = false;
          return;
        }

        this.allProfileTasks = Array.isArray(resp) ? resp : [resp];
        const latestTask = this.allProfileTasks[this.allProfileTasks.length - 1];
        this.profileTask = latestTask;

        // APPLY carry-forward from all history
        this.applyCarryForwardYesFromHistory(this.allProfileTasks);

        // set confirmations from latest
        this.profileVerifiedConfirmation = this.profileTask?.profileVerified ? true : null;
        this.serviceVerifiedConfirmation = this.profileTask?.serviceVerified ? true : null;

        this.isLoading = false;
      },
      error: (error) => {
        console.error("Error loading task:", error);
        this.isLoading = false;
      }
    });
  }

  // pilih rekod dari sejarah semakan (jika UI masih ada)
  selectTask(index: number) {
    const t = this.allProfileTasks[index];
    if (t) {
      this.profileTask = t;
      this.initializeFieldVerification();
      if (t.fieldVerificationData && t.fieldVerificationData !== "null") {
        try {
          const parsed = JSON.parse(t.fieldVerificationData);
          this.normalizeAndApplyFieldVerification(parsed);
        } catch (e) {
          console.error('Gagal parse fieldVerificationData for selected task', e);
        }
      } else {
        if (t.profileVerified) {
          this.fieldVerification.profile.militaryNo.verified = true;
          this.fieldVerification.profile.name.verified = true;
          this.fieldVerification.profile.nricNo.verified = true;
        }
        if (t.serviceVerified) {
          this.fieldVerification.service.pensionStatus.verified = true;
          this.fieldVerification.service.serviceStartDate.verified = true;
          this.fieldVerification.service.serviceEndDate.verified = true;
          this.fieldVerification.service.serviceReckonableDate.verified = true;
        }
      }
      this.calculateProgress();
    }
  }

  private ensureUIVisibility(): void {
    if (!this.profileTask || !this.fieldVerification) return;

    const p = this.fieldVerification.profile;
    const allP = p.militaryNo.verified === true && p.name.verified === true && p.nricNo.verified === true;
    if (!allP) this.profileTask.profileVerified = false;

    const s = this.fieldVerification.service;
    const sChecks = [
      this.isNewPensionStatusUnknown() ? true : s.pensionStatus.verified === true,
      s.serviceStartDate.verified === true,
      s.serviceEndDate.verified === true,
      s.serviceReckonableDate.verified === true
    ];
    if (!sChecks.every(v => v === true)) this.profileTask.serviceVerified = false;
  }

  getOrdinalNumber(num: number): string {
    const ordinalKey = num.toString();
    const translation = this.translateService.instant(
      `profileCompletion.ordinalNumbers.${ordinalKey}`
    );
    if (translation && translation !== `profileCompletion.ordinalNumbers.${ordinalKey}`) {
      return translation;
    }
    return "";
  }

  getNewPensionStatus(newPensionStatus: NewPensionStatusEnum) {
    switch (newPensionStatus) {
      case "UNKNOWN":
        return "common.unknown";
      case "PENSIONED":
        return "common.yes";
      case "NOT_PENSIONED":
        return "common.no";
      default:
        return "common.unknown";
    }
  }

  isNewPensionStatusUnknown(): boolean {
    return this.profileTask?.newPensionStatus === "UNKNOWN";
  }

  submitVerification(): void {
    if (!this.profileTask || this.isSubmitting) {
      return;
    }

    if (!this.disclaimerAccepted) {
      this.sweetAlertService.errorMessage(
        "update",
        this.translateService.instant("profileCompletion.pleaseAcceptDisclaimer")
      );
      return;
    }

    const totalSelected = this.getTotalSelected();
    const totalRequired = this.getTotalRequiredFields();
    if (totalSelected < totalRequired) {
      const missingCount = totalRequired - totalSelected;
      const incompleteFields = this.getIncompleteFields();

      const fieldList = incompleteFields.length
        ? `<div style="text-align: center; margin-top: 10px;">
    <ul style="display: inline-block; text-align: left; margin: 0; padding-left: 18px; list-style-position: inside;">
       ${incompleteFields
         .map((field) => `<li style="margin-bottom: 8px; font-weight: 500;">${field}</li>`)
         .join("")}
     </ul></div>`
        : "";

      Swal.fire({
        icon: "warning",
        title: this.translateService.instant("common.warning") || "Amaran",
        html: `
      <p style="margin-bottom: 15px; text-align: center;">
        ${this.translateService.instant("profileCompletion.incompleteSelectionWarning", {
          missing: missingCount,
        }) ||
          `Masih ada ${missingCount} pilihan yang belum dibuat:`}
      </p>
      <div style="text-align: center; margin-top: 15px;">
        ${fieldList}
      </div>
    `,
        confirmButtonText: this.translateService.instant("common.ok") || "OK",
        confirmButtonColor: "#f39c12",
        customClass: {
          popup: "swal-wide",
        },
      });
      return;
    }

    if (this.isNewPensionStatusUnknown() && this.serviceProgress.verified === this.serviceProgress.total) {
      this.sweetAlertService.errorMessage(
        "update",
        this.translateService.instant("profileCompletion.cannotConfirmServiceUnknownPension")
      );
      return;
    }

    const allVerified = this.isAllFieldsVerified();

    if (allVerified) {
      const confirmMessage =
        this.translateService.instant("profileCompletion.allVerifiedYes") || "Anda telah mengesahkan semua butiran adalah betul?";

      Swal.fire({
        title:
          this.translateService.instant("profileCompletion.confirmTitleYes") ||
          this.translateService.instant("common.confirm") ||
          "Pengesahan",
        text: confirmMessage,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: this.translateService.instant("common.yes") || "Ya",
        cancelButtonText: this.translateService.instant("common.cancel") || "Tidak",
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
      }).then((result) => {
        if (result.isConfirmed) {
          this.proceedWithSubmission();
        }
      });
    } else {
      const header = this.translateService.instant("profileCompletion.needsCorrection");
      const notificationNotice = this.translateService.instant("profileCompletion.notificationNotice");

      const notVerifiedFields = this.getUnverifiedFieldNames();

      const listHtml = notVerifiedFields.length
        ? `<div style="text-align: center; margin-top: 10px;">
        <ul style="display: inline-block; text-align: left; margin: 0; padding-left: 18px; list-style-position: inside;">
            ${notVerifiedFields.map((n) => `<li style="margin-bottom: 6px;">${n}</li>`).join("")}
        </ul>
        </div>`
        : `<p style="text-align:center; margin-top:8px;">${this.translateService.instant("profileCompletion.noDetailsListed")}</p>`;

      const htmlMessage = `
    <div style="text-align: center; padding: 0 10px;">
        <p style="margin: 0 0 8px 0; line-height: 1.4;">${header}</p>
        ${listHtml}
        <div style="display: flex; justify-content: center; margin-top: 15px;">
            <p style="margin: 0; line-height: 1.5; text-align: center; max-width: 380px; width: 100%;">
                ${notificationNotice}
            </p>
        </div>
    </div>
    `;

      Swal.fire({
        title: this.translateService.instant("profileCompletion.confirmTitleNo"),
        html: htmlMessage,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: this.translateService.instant("common.yes"),
        cancelButtonText: this.translateService.instant("common.cancel"),
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        customClass: {
          popup: "swal-wide",
        },
      }).then((result) => {
        if (result.isConfirmed) {
          this.proceedWithSubmission();
        }
      });
    }
  }

  private getIncompleteFields(): string[] {
    const incompleteFields: string[] = [];

    if (!this.profileTask?.profileVerified) {
      if (this.fieldVerification.profile.militaryNo.verified === null) {
        incompleteFields.push(this.translateService.instant("profileCompletion.militaryNo"));
      }
      if (this.fieldVerification.profile.name.verified === null) {
        incompleteFields.push(this.translateService.instant("profileCompletion.name"));
      }
      if (this.fieldVerification.profile.nricNo.verified === null) {
        incompleteFields.push(this.translateService.instant("profileCompletion.nricNo"));
      }
    }

    if (!this.profileTask?.serviceVerified) {
      if (!this.isNewPensionStatusUnknown() && this.fieldVerification.service.pensionStatus.verified === null) {
        incompleteFields.push(this.translateService.instant("profileCompletion.pensionStatus"));
      }
      if (this.fieldVerification.service.serviceStartDate.verified === null) {
        incompleteFields.push(this.translateService.instant("profileCompletion.serviceStartDate"));
      }
      if (this.fieldVerification.service.serviceEndDate.verified === null) {
        incompleteFields.push(this.translateService.instant("profileCompletion.serviceEndDate"));
      }
      if (this.fieldVerification.service.serviceReckonableDate.verified === null) {
        incompleteFields.push(this.translateService.instant("profileCompletion.serviceReckonableDate"));
      }
    }

    return incompleteFields;
  }

  private getUnverifiedFieldNames(): string[] {
    const unverified: string[] = [];

    if (!this.profileTask?.profileVerified) {
      const p = this.fieldVerification.profile;
      if (p.militaryNo.verified === false) {
        unverified.push(this.translateService.instant("profileCompletion.militaryNo"));
      }
      if (p.name.verified === false) {
        unverified.push(this.translateService.instant("profileCompletion.name"));
      }
      if (p.nricNo.verified === false) {
        unverified.push(this.translateService.instant("profileCompletion.nricNo"));
      }
    }

    if (!this.profileTask?.serviceVerified) {
      const s = this.fieldVerification.service;
      if (!this.isNewPensionStatusUnknown() && s.pensionStatus.verified === false) {
        unverified.push(this.translateService.instant("profileCompletion.pensionStatus"));
      }
      if (s.serviceStartDate.verified === false) {
        unverified.push(this.translateService.instant("profileCompletion.serviceStartDate"));
      }
      if (s.serviceEndDate.verified === false) {
        unverified.push(this.translateService.instant("profileCompletion.serviceEndDate"));
      }
      if (s.serviceReckonableDate.verified === false) {
        unverified.push(this.translateService.instant("profileCompletion.serviceReckonableDate"));
      }
    }

    return unverified;
  }

  private proceedWithSubmission(): void {
    this.isSubmitting = true;
    const command: ProfileCompletionVerifyTaskCommand = {
      militaryNo: this.militaryNo,
      profileVerified: this.profileProgress.verified === this.profileProgress.total,
      serviceVerified: this.serviceProgress.verified === this.serviceProgress.total,
      fieldVerificationData: JSON.stringify(this.fieldVerification),
    };

    this.userControllerService.verifyProfileCompletionTaskPost(command).subscribe({
      next: (result) => {
        this.isSubmitting = false;

        // reset warned fields for next session/modal
        this.warnedFields.clear();

        const allVerified = this.isAllFieldsVerified();
        const messageKey = allVerified ? "profileCompletion.verificationSuccess" : "profileCompletion.verificationSuccess2";

        const message = allVerified
          ? this.translateService.instant(messageKey)
          : this.translateService.instant(messageKey, {
              totalVerified: this.profileProgress.verified + this.serviceProgress.verified,
              totalFields: this.profileProgress.total + this.serviceProgress.total,
            });

        this.sweetAlertService.successMessage("update", message);
        this.close();
      },
      error: (error) => {
        this.isSubmitting = false;
        this.sweetAlertService.errorMessage("update", this.translateService.instant("profileCompletion.verificationFailed"));
      },
    });
  }

  close(): void {
    this.onClose.emit();
  }
}