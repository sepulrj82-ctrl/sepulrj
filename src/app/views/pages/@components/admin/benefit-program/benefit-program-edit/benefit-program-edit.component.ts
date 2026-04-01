import {Component, OnInit} from "@angular/core";
import {FormsModule, NgForm} from "@angular/forms";
import {DatePipe, NgClass, NgForOf, NgIf} from "@angular/common";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {ActivatedRoute, Router} from "@angular/router";
import {HttpClient} from "@angular/common/http";
import {NgbModal, NgbNav, NgbNavContent, NgbNavItem, NgbNavLink, NgbNavOutlet} from "@ng-bootstrap/ng-bootstrap";
import {BenefitProgramControllerService} from "../../../../../../@services/gen/api/benefitProgramController.service";

import {
    BenefitProgram,
    BenefitProgramCategoryDto,
    BenefitProgramDto,
    FileUploadDto,
    UpsertBenefitProgramCommand,
} from "../../../../../../@services/gen";

import { VendorDto } from "../../../../../../@services/gen/model/vendorDto";
import { Vendor } from "../../../../../../@services/gen/model/vendor";


import {SweetAlertService} from "../../../../../../@services/sweet-alert.service";
import {CardComponent} from "../../../../@shared/card/card/card.component";
import {CardContentComponent} from "../../../../@shared/card/card-content/card-content.component";
import {CardHeaderComponent} from "../../../../@shared/card/card-header/card-header.component";
import {CardFooterComponent} from "../../../../@shared/card/card-footer/card-footer.component";
import {FileUpload2Component} from "../../../../@shared/file-upload2/file-upload2.component";
import {BtnProcessComponent} from "../../../../@shared/btn-process/btn-process.component";
import {AngularEditorConfig, AngularEditorModule,} from "@kolkov/angular-editor";
import {BenefitProgramVoucherSettingsComponent} from "../benefit-program-voucher-settings/benefit-program-voucher-settings.component";
import {BenefitProgramVoucherDownloadsComponent} from "../benefit-program-voucher-downloads/benefit-program-voucher-downloads.component";


declare module "../../../../../../@services/gen" {

    export interface BenefitProgram {
        titleEn?: string;
        titleBm?: string;
        descriptionEn?: string;
        descriptionBm?: string;
        eligibilityCriteriaEn?: string;
        eligibilityCriteriaBm?: string;
    }
}

@Component({
    selector: "app-benefit-program-edit",
    standalone: true,
    imports: [
        NgIf,
        NgForOf,
        NgClass,
        TranslatePipe,
        FormsModule,
        DatePipe,
        CardComponent,
        CardContentComponent,
        CardHeaderComponent,
        CardFooterComponent,
        AngularEditorModule,
        FileUpload2Component,
        BtnProcessComponent,
        NgbNav,
        NgbNavItem,
        NgbNavLink,
        NgbNavContent,
        NgbNavOutlet,
        BenefitProgramVoucherSettingsComponent,
        BenefitProgramVoucherDownloadsComponent,
    ],
    templateUrl: "./benefit-program-edit.component.html",
    styleUrl: "./benefit-program-edit.component.scss",
})
export class BenefitProgramEditComponent implements OnInit {
    benefitProgramDto: BenefitProgramDto;
    id: number;
    isLoading: boolean = false;
    isSubmitting: boolean = false;
    isEditMode = false;
    activeTab = 1;
    existingBannerImage: FileUploadDto;
    existingThumbnailImage: FileUploadDto;
    categories: BenefitProgramCategoryDto[] = [];
    selectedCategoryName: string = "";
    vendors: VendorDto[] = []; // Using the imported DTO

    // NEW VARIABLES
    newVendorName: string = "";
    isAddingVendor: boolean = false;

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
        fonts: [
            {class: 'arial', name: 'Arial'},
            {class: 'calibri', name: 'Calibri'},
            {class: 'calibri-light', name: 'Calibri Light'},
            {class: 'aptos', name: 'Aptos'},
            {class: 'aptos-display', name: 'Aptos Display'},
            {class: 'aptos-light', name: 'Aptos Light'},
            {class: 'aptos-serif', name: 'Aptos Serif'}
        ],
        toolbarHiddenButtons: [
            [],
            ["undo","redo","strikeThrough","subscript","superscript","indent","outdent","heading"],
            ["textColor","backgroundColor","customClasses","insertImage","insertVideo","insertHorizontalRule","removeFormat","toggleEditorMode"],
        ],
    };

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private alertService: SweetAlertService,
        protected httpClient: HttpClient,
        private bpService: BenefitProgramControllerService,
        private tl: TranslateService,
        private modalService: NgbModal
    ) {}

    ngOnInit(): void {
        this.loadVendor();
        this.loadCategories();
        this.route.queryParams.subscribe((params) => {
            this.id = params["id"] ? params["id"] : null;
            if (this.id) {
                this.isEditMode = true;
                this.getBenefitProgram();
            } else {
                this.initBenefitProgram();
            }
        });
    }

    loadCategories() {
        this.bpService.getBenefitProgramCategoryListGet().subscribe(
            (res) => {
                this.categories = res;
            },
            (error) => {
                console.log("Error loading categories", error);
            }
        );
    }

    loadVendor() {
        this.bpService.getVendorListGet().subscribe(
            (res) => {
                this.vendors = res;
            },
            (error) => {
                console.log("Error loading vendors", error);
            }
        );
    }


    openAddVendorModal(content: any) {
        this.newVendorName = "";
        this.isAddingVendor = false;
        this.modalService.open(content, { centered: true, size: 'sm' });
    }

    saveNewVendor() {
        if (!this.newVendorName || !this.newVendorName.trim()) return;

        this.isAddingVendor = true;

        const command = {
            vendor: {
                id: null,
                name: this.newVendorName,
                status: true
            }
        };

        this.bpService.upsertVendorPost(command as any).subscribe(
            (res) => {
                this.isAddingVendor = false;
                this.modalService.dismissAll();

                // TRANSLATED SUCCESS MESSAGE
                this.alertService.successMessage(
                    "create",
                    this.tl.instant('admin.benefitProgram.detail.vendorAddedSuccess')
                );

                this.loadVendor();

                if (res && (res as any).id) {
                    this.benefitProgramDto.vendorId = (res as any).id;
                }
            },
            (error) => {
                this.isAddingVendor = false;
                console.error("Error adding vendor", error);

                // TRANSLATED ERROR MESSAGE
                this.alertService.errorMessage(
                    "create",
                    this.tl.instant('admin.benefitProgram.detail.vendorAddError')
                );
            }
        );
    }

    deleteSelectedVendor() {
        if (!this.benefitProgramDto.vendorId) {
            // TRANSLATED WARNING
            this.alertService.errorMessage(
                "delete",
                this.tl.instant('admin.benefitProgram.detail.selectVendorToDelete')
            );
            return;
        }

        this.alertService.confirmAction("delete").then((result) => {
            if (result.isConfirmed) {
                this.bpService.deleteVendorPost(this.benefitProgramDto.vendorId).subscribe(
                    () => {
                        // TRANSLATED SUCCESS MESSAGE
                        this.alertService.successMessage(
                            "delete",
                            this.tl.instant('admin.benefitProgram.detail.vendorDeletedSuccess')
                        );

                        this.benefitProgramDto.vendorId = null;
                        this.loadVendor();
                    },
                    (error) => {
                        console.error(error);
                        // TRANSLATED ERROR MESSAGE
                        this.alertService.errorMessage(
                            "delete",
                            this.tl.instant('admin.benefitProgram.detail.vendorDeleteInUseError')
                        );
                    }
                );
            }
        });
    }

    initBenefitProgram() {
        this.benefitProgramDto = {
            active: true,
            status: true,
            vendorId: null,
            titleEn: '',
            titleBm: '',
            descriptionEn: '',
            descriptionBm: '',
            eligibilityCriteriaEn: '',
            eligibilityCriteriaBm: ''
        } as BenefitProgramDto;
    }

    getBenefitProgram() {
        this.isLoading = true;
        this.bpService.getBenefitProgramByIdGet(this.id).subscribe(
            (res) => {
                this.benefitProgramDto = res;
                this.selectedCategoryName = res.categoryName;

                this.benefitProgramDto.titleEn = res.titleEn;
                this.benefitProgramDto.titleBm = res.titleBm;
                this.benefitProgramDto.descriptionEn = res.descriptionEn;
                this.benefitProgramDto.descriptionBm = res.descriptionBm;
                this.benefitProgramDto.eligibilityCriteriaEn = res.eligibilityCriteriaEn;
                this.benefitProgramDto.eligibilityCriteriaBm = res.eligibilityCriteriaBm;
                this.benefitProgramDto.instructionEn = (res as any).instructionEn;
                this.benefitProgramDto.instructionBm = (res as any).instructionBm;

                this.existingBannerImage = {
                    entryId: null,
                    publicLink: res.bannerImageUrl,
                };

                this.existingThumbnailImage = {
                    entryId: null,
                    publicLink: res.thumbnailImageUrl,
                };

                this.isLoading = false;
            },
            (error) => {
                this.isLoading = false;
                console.log(error);
                this.alertService.errorMessage("update", this.tl.instant("common.errorUUIDNotValid"), "Error");
                this.router.navigateByUrl("/admin/benefit-program/list");
            }
        );
    }

    prepare(): UpsertBenefitProgramCommand {
        let _model: BenefitProgram = {
            id: this.benefitProgramDto.id,
            uuid: this.benefitProgramDto.uuid,

            // START: UPDATED FIELD MAPPING TO SUPPORT DUAL-LANGUAGE
            // We set the base fields (title, description, eligibilityCriteria) to the English version,
            // as required by the API if it still uses single fields primarily.
            title: this.benefitProgramDto.titleEn,
            titleEn: this.benefitProgramDto.titleEn,
            titleBm: this.benefitProgramDto.titleBm,

            description: this.benefitProgramDto.descriptionEn,
            descriptionEn: this.benefitProgramDto.descriptionEn,
            descriptionBm: this.benefitProgramDto.descriptionBm,

            eligibilityCriteria: this.benefitProgramDto.eligibilityCriteriaEn,
            eligibilityCriteriaEn: this.benefitProgramDto.eligibilityCriteriaEn,
            eligibilityCriteriaBm: this.benefitProgramDto.eligibilityCriteriaBm,

            instruction: this.benefitProgramDto.instructionEn, // Assuming base instruction uses EN
            instructionEn: this.benefitProgramDto.instructionEn,
            instructionBm: this.benefitProgramDto.instructionBm,

            provider: this.benefitProgramDto.provider,
            contactInfo: this.benefitProgramDto.contactInfo,
            effectiveStartDate: this.benefitProgramDto.effectiveStartDate,
            effectiveEndDate: this.benefitProgramDto.effectiveEndDate,
            bannerImageUrl: this.benefitProgramDto.bannerImageUrl,
            thumbnailImageUrl: this.benefitProgramDto.thumbnailImageUrl,
        } as BenefitProgram;

        return {
            benefitProgram: _model,
            categoryName: this.selectedCategoryName,
            vendorId: this.benefitProgramDto.vendorId
        };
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

                this.bpService.upsertBenefitProgramPost(_command).subscribe(
                    (res) => {
                        this.benefitProgramDto = res;
                        this.isSubmitting = false;
                        this.alertService.successMessage(this.isEditMode ? "update" : "create");
                        this.router.navigateByUrl("/admin/benefit-program");
                    },
                    (error) => {
                        this.isSubmitting = false;
                        this.alertService.errorMessage(this.isEditMode ? "update" : "create", error?.error?.message);
                    }
                );
            } else {
                this.isSubmitting = false;
            }
        });
    }

    getUploadResultBanner(evt) {
        this.benefitProgramDto.bannerImageUrl = evt?.fileUploadDto?.publicLink;
    }

    getUploadResultThumbnail(evt) {
        this.benefitProgramDto.thumbnailImageUrl = evt?.fileUploadDto?.publicLink;
    }

    onBack() {
        this.router.navigateByUrl("/admin/benefit-program");
    }

    removeUploader() {}
}