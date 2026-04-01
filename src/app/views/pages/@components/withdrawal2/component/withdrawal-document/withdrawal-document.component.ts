import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import {
    WithdrawalController2Service,
    WithdrawalDocumentDto,
    WithdrawalEducation,
    WithdrawalHajj,
    WithdrawalSampleDocumentControllerService,
    GetPagedWithdrawalSampleDocumentQuery
} from "../../../../../../@services/gen";
import { FileUpload2Component } from "../../../../@shared/file-upload2/file-upload2.component";
import { NgIf, NgFor } from "@angular/common";
import Swal from "sweetalert2";
import { WithdrawalAttachment } from "../../../../../../@services/gen/model/withdrawalAttachment";
import { TranslatePipe } from "@ngx-translate/core";

@Component({
    selector: "app-withdrawal-document",
    standalone: true,
    imports: [
        NgIf,
        FileUpload2Component,
        NgFor,
        TranslatePipe,
    ],
    templateUrl: "./withdrawal-document.component.html",
    styleUrl: "./withdrawal-document.component.scss",
})
export class WithdrawalDocumentComponent implements OnInit {
    @Input() withdrawalDto: WithdrawalHajj | WithdrawalEducation;
    @Output() formSuccess = new EventEmitter<any>();
    @Output() formFailed = new EventEmitter<any>();

    withdrawalDocuments: WithdrawalDocumentDto[] = [];
    fileUploadCounts: { [code: string]: number } = {};
    activeSampleCodes: Set<string> = new Set();

    constructor(
        private withdrawalControllerService: WithdrawalController2Service,
        private sampleService: WithdrawalSampleDocumentControllerService
    ) {}

    ngOnInit() {
        this.getDocumentList();

        this.checkActiveSamples();
    }


    checkActiveSamples() {
        const query: GetPagedWithdrawalSampleDocumentQuery = {
            filter: "",
            pageRequest: {
                page: 0,
                size: 200
            }
        };

        this.sampleService.getPagedWithdrawalSampleDocumentPost(query).subscribe({
            next: (res) => {
                if (res && res.content) {
                    this.activeSampleCodes.clear();
                    res.content.forEach(doc => {

                        if (doc.documentCode && doc.status === true) {
                            this.activeSampleCodes.add(doc.documentCode);
                        }
                    });
                }
            },
            error: (err) => {
                console.error("Failed to load sample status", err);
            }
        });
    }


    hasActiveSample(code: string): boolean {
        return this.activeSampleCodes.has(code);
    }


    getDocumentList() {
        this.withdrawalControllerService
            .syncWithdrawalDocumentGet(
                this.withdrawalDto?.withdrawalType.toString(),
                "body",
                false,
                { httpHeaderAccept: "application/json" as any }
            )
            .subscribe((res) => {
                this.withdrawalDocuments = [...res].sort((a, b) =>
                    a.code.localeCompare(b.code)
                );
                for (const doc of this.withdrawalDocuments) {
                    this.fileUploadCounts[doc.code] = 1;
                }
            });
    }

    isDocumentRequired(data: any): boolean {
        return data.checklistRequirement === "REQUIRED";
    }

    addUploader(code: string) {
        this.fileUploadCounts[code] = (this.fileUploadCounts[code] || 0) + 1;
    }

    removeUploader(code: string, idx: number) {
        if (this.withdrawalDto.withdrawalAttachments) {
            this.withdrawalDto.withdrawalAttachments =
                this.withdrawalDto.withdrawalAttachments.filter(
                    (att) =>
                        !(
                            att.documentCode === code &&
                            this.getFileIndexByOrder(code, att) === idx
                        )
                );
        }
        if (this.fileUploadCounts[code] > 1) this.fileUploadCounts[code]--;
    }

    onFileUploaded(code: string, evt: any, idx: number) {
        const newAttachment: WithdrawalAttachment = {
            documentCode: evt.data.code,
            documentTitle: evt.data.title || evt.fileUploadDto.filename,
            filename: evt.data.title || evt.fileUploadDto.filename,
            type: evt.data.withdrawalType,
            url: evt.fileUploadDto.publicLink,
            entryId: evt.fileUploadDto.entryId,
        } as WithdrawalAttachment;

        if (!this.withdrawalDto.withdrawalAttachments) {
            this.withdrawalDto.withdrawalAttachments = [];
        }

        let count = 0;
        let replaced = false;
        for (let i = 0; i < this.withdrawalDto.withdrawalAttachments.length; i++) {
            if (this.withdrawalDto.withdrawalAttachments[i].documentCode === code) {
                if (count === idx) {
                    this.withdrawalDto.withdrawalAttachments[i] = newAttachment;
                    replaced = true;
                    break;
                }
                count++;
            }
        }
        if (!replaced) this.withdrawalDto.withdrawalAttachments.push(newAttachment);
    }

    getExistingFiles(
        code: string
    ): { publicLink: string; entryId: string; filename: string }[] {
        const attachments = this.withdrawalDto.withdrawalAttachments || [];
        return attachments
            .filter((att) => att.documentCode === code)
            .map((foundAtt) => ({
                entryId: foundAtt.entryId ?? null,
                publicLink: foundAtt.url || "",
                filename: foundAtt.filename || "",
            }));
    }

    getExistingFileByIndex(code: string, idx: number) {
        return (
            this.getExistingFiles(code)[idx] || { entryId: null, publicLink: "" }
        );
    }

    getFileIndexByOrder(code: string, att: WithdrawalAttachment): number {
        return this.getExistingFiles(code).findIndex(
            (f) => f.publicLink === att.url
        );
    }

    isAllRequiredDocumentsUploaded(): boolean {
        if (!this.withdrawalDocuments || !this.withdrawalDto?.withdrawalAttachments)
            return false;
        const requiredCodes = this.withdrawalDocuments
            .filter((doc) => this.isDocumentRequired(doc))
            .map((doc) => doc.code);
        return requiredCodes.every((code) =>
            this.withdrawalDto.withdrawalAttachments.some(
                (att) => att.documentCode === code
            )
        );
    }

    onSubmit() {
        if (!this.isAllRequiredDocumentsUploaded()) {
            Swal.fire({
                icon: "error",
                title: "Dokumen Tidak Lengkap",
                text: "Sila muat naik dokumen wajib.",
                confirmButtonText: "OK",
            });
            this.formFailed.emit();
            return;
        }
        this.formSuccess.emit(this.withdrawalDto);
    }

    viewSample(docCode: string, docTitle: string) {

        if (!this.hasActiveSample(docCode)) return;

        const newTab = window.open('', '_blank');

        if (newTab) {
            newTab.document.write(`
                <html>
                    <head><title>Sedang Memuatkan...</title></head>
                    <body style="display:flex; justify-content:center; align-items:center; height:100vh; font-family:sans-serif;">
                        <div style="text-align:center;">
                            <h2>Sila tunggu, sedang mendapatkan dokumen...</h2>
                            <p>${docTitle}</p>
                        </div>
                    </body>
                </html>
            `);
        }

        this.sampleService.getSampleByCodeGet(docCode).subscribe({
            next: (res) => {
                if (res && res.docUrl && newTab) {
                    newTab.location.href = res.docUrl;
                } else {
                    if (newTab) newTab.close();
                    Swal.fire("Info", "Tiada contoh dokumen untuk kategori ini.", "info");
                }
            },
            error: (err) => {
                console.error(err);
                if (newTab) newTab.close();
                Swal.fire("Ralat", "Gagal mendapatkan contoh dokumen.", "error");
            }
        });
    }
}