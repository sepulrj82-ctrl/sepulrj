import { Injectable, OnInit } from "@angular/core";
import Swal from "sweetalert2";
import { TranslateService } from "@ngx-translate/core";
import {
  AppConfigControllerService,
  MessageTemplateConfigControllerService,
} from "./gen";
import { LangService } from "./lang.service";

@Injectable({
  providedIn: "root",
})
export class SweetAlertService {
  translation: any;
  isLoading: boolean = false;
  minTotalBalanceAmount = 0.0;

  constructor(
    private tl: TranslateService,
    private langService: LangService,
    private mtc: MessageTemplateConfigControllerService,
    private appConfig: AppConfigControllerService,
  ) {}

  translateLabel() {
    this.tl.stream("AAAA").subscribe((res: string) => {

      console.log(`Init translation`, )

      this.translation = this.tl.instant([
        "error.actionMessage.create.title",
        "error.actionMessage.create.text",
        "error.actionMessage.create.btnYes",
        "error.actionMessage.update.title",
        "error.actionMessage.update.text",
        "error.actionMessage.update.btnYes",
        "error.actionMessage.delete.title",
        "error.actionMessage.delete.text",
        "error.actionMessage.delete.btnYes",
        "error.actionMessage.submit.title",
        "error.actionMessage.submit.text",
        "error.actionMessage.submit.btnYes",
        "error.actionMessage.btnNo",
        "error.confirmActivateAction.activate.title",
        "error.confirmActivateAction.activate.text",
        "error.confirmActivateAction.activate.btnYes",
        "error.confirmActivateAction.deactivate.title",
        "error.confirmActivateAction.deactivate.text",
        "error.confirmActivateAction.deactivate.btnYes",
        "error.confirmActivateAction.btnNo",
        "error.confirmApproval.title",
        "error.confirmApproval.text",
        "error.confirmApproval.btnApprove",
        "error.confirmApproval.btnReject",
        "error.confirmApproval.btnCancel",
        "error.confirmSession.title",
        "error.confirmSession.text",
        "error.confirmSession.btnApprove",
        "error.confirmSession.btnCancel",
        "error.rejectReason.title",
        "error.rejectReason.placeholder",
        "error.rejectReason.validator",
        "error.rejectReason.btnSend",
        "error.rejectReason.btnCancel",
        "error.successMessage.title",
        "error.successMessage.create",
        "error.successMessage.update",
        "error.successMessage.delete",
        "error.successMessage.approve",
        "error.successMessage.reject",
        "error.successMessage.download",
        "error.successMessage.message",
        "error.errorMessage.title",
        "error.errorMessage.create",
        "error.errorMessage.update",
        "error.errorMessage.delete",
        "error.errorMessage.approve",
        "error.errorMessage.reject",
        "error.errorMessage.download",
        "error.errorMessage.message",
        "error.registerMsg.title",
        "error.registerMsg.text",
        "error.firstTimeMsg.title",
        "error.firstTimeMsg.text",
        "error.proceedLogout.title",
        "error.proceedLogout.text",
        "error.isRequired",
        "error.actionLog.title",
        "error.actionLog.btnSend",
        "error.actionLog.btnCancel",
        "error.notification.title",
        "error.notification.profileUpdateMessage1",
        "error.notification.profileUpdateMessage2",
        "error.notification.profileUpdateMessage3",
        "error.notification.profileUpdateMessage4",
        "error.notification.profileUpdateMessage5",
        "error.notification.profileUpdateMessage6",
        "error.notification.btnUpdateYes",
        "error.notification.btnUpdateNo",
        "error.declareMessage.title",
        "error.declareMessage.text",
        "error.isRequiredTitle",
        "error.isRequiredMsg",
        "error.submissionConfirm.title",
        "error.submissionConfirm.message",
        "error.submissionConfirm.btnYes",
        "error.submissionConfirm.btnNo",
        "contribution.commitment.entitleTitle",
        "contribution.commitment.entitleMsg",
        "contribution.commitment.notEntitleTitle",
        "contribution.commitment.notEntitleMsg",
        "contribution.disclaimer.title",
        "contribution.disclaimer.dateBefore15",
        "contribution.disclaimer.dateAfter15",
        "contribution.attention.title",
        "contribution.attention.message",
        "contribution.disclaimer.attention",
        "contribution.disclaimer.areYouSure",
        "contribution.disclaimer.stopVoluntaryContribution",
        "contribution.disclaimer.exceedsContributionMsg",
      ]);
    });
  }

  confirmAction(
    action: "create" | "update" | "delete" | "submit" | "save",
    text: string = null,
    title: string = null,
    customBtnYesText: string = null,
  ) {
    this.translateLabel();
    const actionMessages = {
      create: {
        title: this.translation["error.actionMessage.create.title"],
        text: this.translation["error.actionMessage.create.text"],
        btnYes: this.translation["error.actionMessage.create.btnYes"],
      },
      update: {
        title: this.translation["error.actionMessage.update.title"],
        text: this.translation["error.actionMessage.update.text"],
        btnYes: this.translation["error.actionMessage.update.btnYes"],
      },
      delete: {
        title: this.translation["error.actionMessage.delete.title"],
        text: this.translation["error.actionMessage.delete.text"],
        btnYes: this.translation["error.actionMessage.delete.btnYes"],
      },
      submit: {
        title: this.translation["error.actionMessage.submit.title"],
        text: this.translation["error.actionMessage.submit.text"],
        btnYes: this.translation["error.actionMessage.submit.btnYes"],
      },
    };
    const {
      title: defaultTitle,
      text: defaultText,
      btnYes,
    } = actionMessages[action];

    return Swal.fire({
      title: title || defaultTitle,
      text: text || defaultText,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> ${customBtnYesText || btnYes}</span>`,
      cancelButtonText: `<span class="d-flex align-items-center"><i class="bx bx-arrow-back me-2"></i> ${this.translation["error.actionMessage.btnNo"]}</span>`,
      reverseButtons: true,
    });
  }

  confirmAppointment() {
    return Swal.fire({
      title: "Sahkan Tempahan Temu Janji",
      text: "Adakah anda pasti ingin mengesahkan tempahan temu janji ini? Pastikan semua maklumat adalah tepat sebelum meneruskan.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> Sahkan</span>`,
      cancelButtonText: `<span class="d-flex align-items-center"><i class="bx bx-x me-2"></i> Batal</span>`,
      reverseButtons: true,
    });
  }

  rejectAppointment() {
    this.translateLabel();
    return Swal.fire({
      title: "Tolak Tempahan Temu Janji",
      input: "textarea",
      inputPlaceholder: "Sila nyatakan sebab penolakan...",
      inputValidator: (value) => {
        if (!value || String(value).trim() === "") {
          return "Sebab penolakan diperlukan.";
        }
        return undefined; // valid input
      },
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> Hantar</span>`,
      cancelButtonText: `<span class="d-flex align-items-center text-white"><i class="bx bx-arrow-back me-2"></i> Batal</span>`,
      reverseButtons: true,
    });
  }

  confirmCompletedAppointment() {
    return Swal.fire({
      title: "Sahkan Kehadiran Pencarum",
      text: "Adakah anda pasti pencarum telah hadir dan temu janji ini telah selesai? Tindakan ini akan menandakan temu janji sebagai SELESAI.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> Tandakan Hadir</span>`,
      cancelButtonText: `<span class="d-flex align-items-center"><i class="bx bx-x me-2"></i> Batal</span>`,
      reverseButtons: true,
    });
  }

  confirmNoShowAppointment() {
    return Swal.fire({
      title: "Sahkan Ketidakhadiran Pencarum",
      text: "Adakah anda pasti pencarum tidak hadir untuk temu janji ini? Tindakan ini akan menandakan temu janji sebagai TIDAK HADIR.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-user-x me-2"></i> Tandakan Tidak Hadir</span>`,
      cancelButtonText: `<span class="d-flex align-items-center"><i class="bx bx-x me-2"></i> Batal</span>`,
      reverseButtons: true,
    });
  }

  confirmUpdateBank() {
    return Swal.fire({
      title: "Sila Sahkan Maklumat Bank",
      text: "Adakah anda pasti maklumat bank yang dipaparkan adalah betul? Klik 'Kemaskini' jika anda ingin mengemaskini maklumat tersebut.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> Sah & Teruskan</span>`,
      cancelButtonText: `<span class="d-flex align-items-center"><i class="bx bx-edit me-2"></i> Kemaskini</span>`,
      reverseButtons: true,
    });
  }

  confirmInquiry() {
    return Swal.fire({
      title: this.tl.instant("inquiry.confirmModal.title"),
      text: this.tl.instant("inquiry.confirmModal.description"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> ${this.tl.instant("inquiry.confirmModal.btnSubmit")}</span>`,
      cancelButtonText: `<span class="d-flex align-items-center"><i class="bx bx-arrow-back me-2"></i> ${this.tl.instant("inquiry.confirmModal.btnCancel")}</span>`,
      reverseButtons: true,
    });
  }

  confirmActivateAction(
    action: "activate" | "deactivate",
    text: string = null,
    title: string = null,
  ) {
    this.translateLabel();
    const actionMessages = {
      activate: {
        title: this.translation["error.confirmActivateAction.activate.title"],
        text: this.translation["error.confirmActivateAction.activate.text"],
        btnYes: this.translation["error.confirmActivateAction.activate.btnYes"],
        btnYesColor: "#05a34a",
      },
      deactivate: {
        title: this.translation["error.confirmActivateAction.deactivate.title"],
        text: this.translation["error.confirmActivateAction.deactivate.text"],
        btnYes:
          this.translation["error.confirmActivateAction.deactivate.btnYes"],
        btnYesColor: "#ff3366",
      },
    };

    const {
      title: defaultTitle,
      text: defaultText,
      btnYes,
      btnYesColor,
    } = actionMessages[action];

    return Swal.fire({
      title: title || defaultTitle,
      text: text || defaultText,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: btnYesColor,
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> ${btnYes}</span>`,
      cancelButtonText: `<span class="d-flex align-items-center"><i class="bx bx-arrow-back me-2"></i> ${this.translation["error.actionMessage.btnNo"]}</span>`,
      reverseButtons: true,
    });
  }

  confirmApprovalAction() {
    this.translateLabel();
    return Swal.fire({
      title: this.translation["error.confirmApproval.title"],
      text: this.translation["error.confirmApproval.text"],
      icon: "warning",
      showCancelButton: true,
      showDenyButton: true, // Adds a Reject button
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      denyButtonColor: "#ff0000", // Color for Reject button
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> ${this.translation["error.confirmApproval.btnApprove"]}</span>`,
      denyButtonText: `<span class="d-flex align-items-center text-white"><i class="bx bx-x me-2"></i> ${this.translation["error.confirmApproval.btnReject"]}</span>`,
      cancelButtonText: `<span class="d-flex align-items-center text-white"><i class="bx bx-arrow-back me-2"></i> ${this.translation["error.confirmApproval.btnCancel"]}</span>`,
      reverseButtons: true,
    });
  }

  confirmSessionAction() {
    this.translateLabel();
    return Swal.fire({
      title: this.translation["error.confirmSession.title"],
      text: this.translation["error.confirmSession.text"],
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> ${this.translation["error.confirmSession.btnApprove"]}</span>`,
      cancelButtonText: `<span class="d-flex align-items-center text-white"><i class="bx bx-arrow-back me-2"></i> ${this.translation["error.confirmSession.btnCancel"]}</span>`,
      reverseButtons: true,
      timer: 30000, // auto close after 30 seconds
      timerProgressBar: true,
      allowOutsideClick: false,
      allowEscapeKey: false,
    });
  }

  rejectReason() {
    this.translateLabel();
    return Swal.fire({
      title: this.translation["error.rejectReason.title"],
      input: "textarea",
      inputPlaceholder: this.translation["error.rejectReason.placeholder"],
      inputValidator: (value) => {
        if (!value || String(value).trim() === "") {
          return this.translation["error.rejectReason.validator"];
        }
        return undefined; // Explicitly return undefined for valid input
      },
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> ${this.translation["error.rejectReason.btnSend"]}</span>`,
      cancelButtonText: `<span class="d-flex align-items-center text-white"><i class="bx bx-arrow-back me-2"></i> ${this.translation["error.rejectReason.btnCancel"]}</span>`,
      reverseButtons: true,
    });
  }

  successMessage(
    action:
      | "create"
      | "update"
      | "delete"
      | "approve"
      | "reject"
      | "download"
      | "success",
    text: string = null,
    title: string = null,
  ) {
    this.translateLabel();
    title = this.translation["error.successMessage.title"];
    const messages = {
      create: this.translation["error.successMessage.create"],
      update: this.translation["error.successMessage.update"],
      delete: this.translation["error.successMessage.delete"],
      approve: this.translation["error.successMessage.approve"],
      reject: this.translation["error.successMessage.reject"],
      download: this.translation["error.successMessage.download"],
    };

    text =
      text ||
      messages[action] ||
      this.translation["error.successMessage.message"];

    return Swal.fire(title, text, "success");
  }

  errorMessage(
    action:
      | "create"
      | "update"
      | "delete"
      | "approve"
      | "reject"
      | "download"
      | "error"
      | "warning",
    text: string = null,
    title: string = null,
  ) {
    this.translateLabel();
    title = this.translation["error.errorMessage.title"];
    const messages = {
      create: this.translation["error.errorMessage.create"],
      update: this.translation["error.errorMessage.update"],
      delete: this.translation["error.errorMessage.delete"],
      approve: this.translation["error.errorMessage.approve"],
      reject: this.translation["error.errorMessage.reject"],
      download: this.translation["error.errorMessage.download"],
    };

    text =
      text ||
      messages[action] ||
      this.translation["error.errorMessage.message"];

    return Swal.fire(title, text, "error");
  }

  actionLog() {
    this.translateLabel();
    return Swal.fire({
      title: this.translation["error.actionLog.title"],
      input: "textarea",
      inputValidator: (value) => {
        if (!value || String(value).trim() === "") {
          return this.translation["error.isRequired"];
        }
        return undefined; // Explicitly return undefined for valid input
      },
      showCancelButton: true,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> ${this.translation["error.actionLog.btnSend"]}</span>`,
      cancelButtonText: `<span class="d-flex align-items-center text-white"><i class="bx bx-arrow-back me-2"></i> ${this.translation["error.actionLog.btnCancel"]}</span>`,
      reverseButtons: true,
    });
  }

  profileUpdateNotification(
    action:
      | "notify1"
      | "notify2"
      | "notify3"
      | "notify4"
      | "notify5"
      | "notify6",
    text: string = null,
    title: string = null,
  ) {
    this.translateLabel();

    const defaultTextMap = {
      // notify1: this.translation["error.notification.profileUpdateMessage1"],
      // notify2: this.translation["error.notification.profileUpdateMessage2"],
      // notify3: this.translation["error.notification.profileUpdateMessage3"],
      // notify4: this.translation["error.notification.profileUpdateMessage4"],
      // notify5: this.translation["error.notification.profileUpdateMessage5"],
      // notify6: this.translation["error.notification.profileUpdateMessage6"],
      notify1: 'Sila kemaskini maklumat kontak kecemasan',
      notify2: 'Sila kemaskini maklumat kontak kecemasan dan sahkan nombor telefon',
      notify3: 'Sila kemaskini maklumat bank',
      notify4: 'Sila kemaskini maklumat profil',
      notify5: 'Sila sahkan nombor telefon anda',
      notify6: 'Sila kemaskini maklumat profil sebelum meneruskan permohonan',
    };

    const defaultTitle = 'Kemaskini Profil'
    // const defaultTitle =
    //   this.translation["error.notification.title"] || "Notification";

    return Swal.fire({
      title: title || defaultTitle,
      html: text || defaultTextMap[action],
      icon: "warning",
      showCancelButton: false,
      confirmButtonColor: "#2e378e",
      cancelButtonColor: "#7987a1",
      // confirmButtonText: `<span class="d-flex align-items-center">${this.translation["error.notification.btnUpdateYes"]}</span>`,
      confirmButtonText: `<span class="d-flex align-items-center">Kemaskini Profil</span>`,
      // cancelButtonText: `<span class="d-flex align-items-center">${this.translation["error.notification.btnUpdateNo"]}</span>`,
      reverseButtons: true,
    });
  }

  profileUpdateNotificationCannotClose(
    action:
      | "notify1"
      | "notify2"
      | "notify3"
      | "notify4"
      | "notify5"
      | "notify6",
    text: string = null,
    title: string = null,
  ) {
    this.translateLabel();

    const defaultTextMap = {
      notify1: this.translation["error.notification.profileUpdateMessage1"],
      notify2: this.translation["error.notification.profileUpdateMessage2"],
      notify3: this.translation["error.notification.profileUpdateMessage3"],
      notify4: this.translation["error.notification.profileUpdateMessage4"],
      notify5: this.translation["error.notification.profileUpdateMessage5"],
      notify6: this.translation["error.notification.profileUpdateMessage6"],
    };

    const defaultTitle =
      this.translation["error.notification.title"] || "Notification";

    return Swal.fire({
      title: title || defaultTitle,
      html: text || defaultTextMap[action],
      icon: "warning",
      showCancelButton: false,
      confirmButtonColor: "#2e378e",
      confirmButtonText: `<span class="d-flex align-items-center">${this.translation["error.notification.btnUpdateYes"]}</span>`,
      allowOutsideClick: false,
      allowEscapeKey: false,
      allowEnterKey: false, // optional
    });
  }

  declareErrorMessage(text: string = null, title: string = null) {
    this.translateLabel();
    title = this.translation["error.declareMessage.title"];
    text = this.translation["error.declareMessage.text"];
    return Swal.fire(title, text, "error");
  }

  async promptBalanceInsufficient(text: string = null, title: string = null) {
    this.translateLabel(); // assuming this is synchronous
    const configValue = await this.getContributionConfig();

    title = this.translation["contribution.commitment.notEntitleTitle"];
    text = `${this.translation["contribution.commitment.notEntitleMsg"]}${configValue}`;

    return Swal.fire(title, text, "error");
  }

  promptBalanceSufficient(text: string = null, title: string = null) {
    this.translateLabel();
    title = this.translation["contribution.commitment.entitleTitle"];
    text = this.translation["contribution.commitment.entitleMsg"];
    return Swal.fire(title, text, "success");
  }

  promptErrorRequiredField(text: string = null, title: string = null) {
    this.translateLabel();
    title = this.translation["error.isRequiredTitle"];
    text = this.translation["error.isRequiredMsg"];
    return Swal.fire(title, text, "error");
  }

  promptSubmissionConfirmation(
    action: "send",
    text: string = null,
    title: string = null,
  ) {
    this.translateLabel();
    const actionMessages = {
      send: {
        title: this.translation["error.submissionConfirm.title"],
        text: this.translation["error.submissionConfirm.message"],
        btnYes: this.translation["error.submissionConfirm.btnYes"],
        btnYesColor: "#05a34a",
      },
    };

    const {
      title: defaultTitle,
      text: defaultText,
      btnYes,
      btnYesColor,
    } = actionMessages[action];

    return Swal.fire({
      title: title || defaultTitle,
      text: text || defaultText,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: btnYesColor,
      cancelButtonColor: "#7987a1",
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> ${btnYes}</span>`,
      cancelButtonText: `<span class="d-flex align-items-center"><i class="bx bx-arrow-back me-2"></i> ${this.translation["error.submissionConfirm.btnNo"]}</span>`,
      reverseButtons: true,
    });
  }

  promptFirstTimeContributor(text: string = null, title: string = null) {
    this.translateLabel();
    title = this.translation["error.firstTimeMsg.title"];
    text = this.translation["error.firstTimeMsg.text"];
    return Swal.fire(title, text, "info");
  }

  promptProceedToLogout(text: string = null, title: string = null) {
    this.translateLabel();
    title = this.translation["error.proceedLogout.title"];
    text = this.translation["error.proceedLogout.text"];
    return Swal.fire(title, text, "info");
  }

  promptSuccessRegister(text: string = null, title: string = null) {
    this.translateLabel();
    title = this.translation["error.registerMsg.title"];
    text = this.translation["error.registerMsg.text"];
    return Swal.fire(title, text, "success");
  }

  async promptAmountConfirmation(
    action: "confirm" | "exceeds",
    title: string = null,
  ) {
    const defaultTitle = await this.getMessage(
      action === "confirm"
        ? "contribution.confirmation"
        : "contribution.tca.exceeds",
    );

    this.translateLabel();
    const swalTitle = title || defaultTitle;

    return Swal.fire({
      title: swalTitle,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: `<span class="d-flex align-items-center"><i class="bx bx-check me-2"></i> ${this.translation["error.submissionConfirm.btnYes"]}</span>`,
      cancelButtonText: `<span class="d-flex align-items-center"><i class="bx bx-arrow-back me-2"></i> ${this.translation["error.submissionConfirm.btnNo"]}</span>`,
      reverseButtons: true,
    });
  }

  async promptStopActionDisclaimer(text: string = null, title: string = null) {
    this.translateLabel();

    if (!title) {
      title = this.translation["contribution.disclaimer.attention"];
    }

    if (!text) {
      text = await this.getMessage("contribution.voluntary.stop");
    }

    return Swal.fire(title, text, "info");
  }

  getMessage(code: string): Promise<string> {
    this.isLoading = true;
    return new Promise((resolve) => {
      this.mtc.getMessageTemplateConfigByCodeGet(code).subscribe((res) => {
        this.isLoading = false;
        if (this.langService.currentLocale === "Malay") {
          resolve(res.msgBodyMs);
        } else {
          resolve(res.msgBodyEn);
        }
      });
    });
  }

  getContributionConfig(): Promise<number> {
    return new Promise((resolve) => {
      this.appConfig
        .getAppConfigByKeyGet("contribution.minTotalBalance")
        .subscribe((res) => {
          const value = +res.value;
          this.minTotalBalanceAmount = value;
          resolve(value);
        });
    });
  }
}
