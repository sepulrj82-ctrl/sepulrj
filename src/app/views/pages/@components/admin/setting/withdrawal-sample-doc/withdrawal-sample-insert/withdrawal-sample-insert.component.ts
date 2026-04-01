import { Component, OnInit } from "@angular/core";
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { CommonModule, NgIf } from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";
import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../../@shared/card/card-content/card-content.component";
import { FileUpload2Component, UploadResultPayload } from "../../../../../@shared/file-upload2/file-upload2.component";


import {
    WithdrawalSampleDocumentControllerService,
    UpsertWithdrawalSampleDocumentCommand,
    WithdrawalSampleDocumentDto,
    FileUploadDto
} from "../../../../../../../@services/gen";
import {BtnProcessComponent} from "@views/pages/@shared/btn-process/btn-process.component";
import {CardFooterComponent} from "@views/pages/@shared/card/card-footer/card-footer.component";


const DOCUMENT_MAPPINGS: { [key: string]: { code: string; name: string; label: string }[] } = {
    'HAJJ': [
        {
            code: 'WHJ01',
            name: 'Surat Tawaran Haji',
            label: 'WHJ01 - Surat Tawaran Haji'
        },
        {
            code: 'WHJ02',
            name: 'Pengesahan Bank',
            label: 'WHJ02 - Pengesahan Bank'
        }
    ],
    'EDUCATION': [
        {
            code: 'WED01',
            name: 'Surat Tawaran IPT',
            label: 'WED01 - Surat Tawaran IPT'
        },
        {
            code: 'WED02',
            name: 'Resit Pembayaran',
            label: 'WED02 - Resit Pembayaran'
        }
    ],
    'HOUSING': [
        {
            code: 'WHS01',
            name: 'Surat Pengesahan Akaun Bank',
            label: 'WHS01 - Surat Pengesahan Akaun Bank'
        },
        {
            code: 'WHS02',
            name: 'Salinan Perjanjian Jual Beli',
            label: 'WHS02 - Salinan Perjanjian Jual Beli'
        },
        {
            code: 'WHS03',
            name: 'Salinan Surat LPPSA /Surat Tawaran Pinjaman BANK / Pembelian Secara Tunai/Surat Kelulusan Pinjaman SPNB',
            label: 'WHS03 - Salinan Surat LPPSA / Tawaran Pinjaman'
        },
        {
            code: 'WHS04',
            name: 'Resit Bayaran Baki Beza/Bil Elektrik/Bil Air',
            label: 'WHS04 - Resit Bayaran Baki Beza/Bil Elektrik/Bil Air'
        },
        {
            code: 'WHS05',
            name: 'Surat Tauliah/Surat Kebelakangan',
            label: 'WHS05 - Surat Tauliah/Surat Kebelakangan'
        },
        {
            code: 'WHS06',
            name: 'Surat Pelepasan Gadaian Pinjaman Pertama dari LPPSA @ Bank',
            label: 'WHS06 - Surat Pelepasan Gadaian Pinjaman Pertama'
        },
        {
            code: 'WHS07',
            name: 'Resit/Surat Pengesahan Bayaran Guaman',
            label: 'WHS07 - Resit/Surat Pengesahan Bayaran Guaman'
        },
        {
            code: 'WHS08',
            name: 'Kad Akuan Masuk Islam',
            label: 'WHS08 - Kad Akuan Masuk Islam'
        },
        {
            code: 'WHS09',
            name: 'Salinan Surat Akujanji Pemegang Pertaruhan',
            label: 'WHS09 - Salinan Surat Akujanji Pemegang Pertaruhan'
        },
        {
            code: 'WHS10',
            name: 'Salinan Surat LPPSA suami/isteri jika pinjaman bersama',
            label: 'WHS10 - Salinan Surat LPPSA suami/isteri'
        },
        {
            code: 'WHS11',
            name: 'Slip Gaji',
            label: 'WHS11 - Slip Gaji'
        },
        {
            code: 'WHS12',
            name: 'Surat Pengesahan Akaun Bank Peguam',
            label: 'WHS12 - Surat Pengesahan Akaun Bank Peguam'
        },
        {
            code: 'WHS13',
            name: 'Geran Tanah/Surat Hak Milik atas nama Ahli atau suami/isteri',
            label: 'WHS13 - Geran Tanah/Surat Hak Milik'
        },
        {
            code: 'WHS14',
            name: 'Surat Tawaran dan Resit Bayaran Premium jika tanah pemberian dari Kerajaan Negeri',
            label: 'WHS14 - Surat Tawaran dan Resit Bayaran Premium'
        }
    ],
    'PROGRAM': [
        {
            code: 'WPR01',
            name: 'Surat Tawaran Program / Pelaburan',
            label: 'WPR01 - Surat Tawaran Program / Pelaburan'
        },
        {
            code: 'WPR02',
            name: 'Borang Penyertaan Program',
            label: 'WPR02 - Borang Penyertaan Program'
        }
    ],
    'FIFTY_YEAR': [
        {
            code: 'WFY01',
            name: 'Salinan Kad Pengenalan (MyKad)',
            label: 'WFY01 - Salinan Kad Pengenalan (MyKad)'
        },
        {
            code: 'WFY02',
            name: 'Surat Pengesahan Akaun Bank Ahli',
            label: 'WFY02 - Surat Pengesahan Akaun Bank Ahli'
        }
    ],
    'VOLUNTARY': [
        {
            code: 'WVL01',
            name: 'Borang Permohonan Pengeluaran Sukarela',
            label: 'WVL01 - Borang Permohonan Pengeluaran Sukarela'
        },
        {
            code: 'WVL02',
            name: 'Salinan Kad Pengenalan',
            label: 'WVL02 - Salinan Kad Pengenalan'
        }
    ],
    'END_OF_SERVICE': [
        {
            code: 'WES01',
            name: 'Surat Tamat Perkhidmatan (JPA/BAT D)',
            label: 'WES01 - Surat Tamat Perkhidmatan (JPA/BAT D)'
        },
        {
            code: 'WES02',
            name: 'Kad Pesara / Kad Bekas Tentera',
            label: 'WES02 - Kad Pesara / Kad Bekas Tentera'
        },
        {
            code: 'WES03',
            name: 'Surat Pengesahan Akaun Bank',
            label: 'WES03 - Surat Pengesahan Akaun Bank'
        }
    ],
    'DISABILITY': [
        {
            code: 'WDI01',
            name: 'Laporan Perubatan (Medical Board Report)',
            label: 'WDI01 - Laporan Perubatan (Medical Board Report)'
        },
        {
            code: 'WDI02',
            name: 'Surat Pengesahan Doktor Pakar',
            label: 'WDI02 - Surat Pengesahan Doktor Pakar'
        },
        {
            code: 'WDI03',
            name: 'Surat Penamatan Perkhidmatan atas Sebab Kesihatan',
            label: 'WDI03 - Surat Penamatan Perkhidmatan atas Sebab Kesihatan'
        },
        {
            code: 'WDI04',
            name: 'Salinan Kad Pengenalan & Akaun Bank',
            label: 'WDI04 - Salinan Kad Pengenalan & Akaun Bank'
        }
    ],
    'DORMANT': [
        {
            code: 'WDO01',
            name: 'Surat Pengesahan Diri / Akuan Sumpah',
            label: 'WDO01 - Surat Pengesahan Diri / Akuan Sumpah'
        },
        {
            code: 'WDO02',
            name: 'Salinan Kad Pengenalan Terkini',
            label: 'WDO02 - Salinan Kad Pengenalan Terkini'
        }
    ],
    'DEATH': [
        {
            code: 'WDT01',
            name: 'Sijil Kematian Ahli',
            label: 'WDT01 - Sijil Kematian Ahli'
        },
        {
            code: 'WDT02',
            name: 'Permit Menguburkan (Jika tiada Sijil Kematian)',
            label: 'WDT02 - Permit Menguburkan'
        },
        {
            code: 'WDT03',
            name: 'Sijil Nikah (Jika Pasangan) / Sijil Lahir (Jika Anak)',
            label: 'WDT03 - Sijil Nikah / Sijil Lahir'
        },
        {
            code: 'WDT04',
            name: 'Sijil Faraid / Perintah Mahkamah / Surat Kuasa Mentadbir',
            label: 'WDT04 - Sijil Faraid / Surat Kuasa Mentadbir'
        },
        {
            code: 'WDT05',
            name: 'Salinan Kad Pengenalan Waris',
            label: 'WDT05 - Salinan Kad Pengenalan Waris'
        },
        {
            code: 'WDT06',
            name: 'Surat Pengesahan Akaun Bank Waris',
            label: 'WDT06 - Surat Pengesahan Akaun Bank Waris'
        }
    ]
};

@Component({
    selector: "app-withdrawal-sample-insert",
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        TranslatePipe,
        CardComponent,
        CardContentComponent,
        NgIf,
        FileUpload2Component,
        BtnProcessComponent,
        CardFooterComponent
    ],
    templateUrl: "./withdrawal-sample-insert.component.html",
    styleUrls: ["./withdrawal-sample-insert.component.scss"]
})
export class WithdrawalSampleInsertComponent implements OnInit {

    form: FormGroup;
    isLoading = false;
    isSubmitting = false;
    isEdit = false;
    id: number | null = null;
    existingFile: FileUploadDto | null = null;

    withdrawalTypes = [
        { label: 'Hajj (Haji)', value: 'HAJJ' },
        { label: 'Education (Pendidikan)', value: 'EDUCATION' },
        { label: 'Housing (Perumahan)', value: 'HOUSING' },
        { label: 'Program (Program)', value: 'PROGRAM' },
        { label: 'Fifty Year (50 Tahun)', value: 'FIFTY_YEAR' },
        { label: 'Voluntary (Sukarela)', value: 'VOLUNTARY' },
        { label: 'End of Service (Tamat Perkhidmatan)', value: 'END_OF_SERVICE' }, // Note: Adjusted value to match MAPPINGS key
        { label: 'Disability (Hilang Upaya)', value: 'DISABILITY' },
        { label: 'Dormant (Dorman)', value: 'DORMANT' },
        { label: 'Death (Kematian)', value: 'DEATH' }
    ];

    availableDocuments: { code: string; name: string; label: string }[] = [];
    selectedDocumentCode: string = '';

    constructor(
        private fb: FormBuilder,
        private route: ActivatedRoute,
        private router: Router,
        private sa: SweetAlertService,
        private wsService: WithdrawalSampleDocumentControllerService,
    ) {
        this.form = this.fb.group({
            id: [null],
            withdrawalType: [null, [Validators.required]],
            documentCode: ['', [Validators.required]],
            name: ['', [Validators.required]],
            docUrl: [''],
            status: [true]
        });
    }

    ngOnInit() {
        this.route.queryParams.subscribe(params => {
            if (params['id']) {
                this.id = +params['id'];
                this.isEdit = true;
                this.loadData(this.id);
            }
        });
    }


    onSubmit(form: any) {
        this.save();
    }

    onWithdrawalTypeChange(typeValue: string) {
        this.availableDocuments = [];
        this.selectedDocumentCode = '';

        this.form.patchValue({ documentCode: '', name: '' });

        if (typeValue && DOCUMENT_MAPPINGS[typeValue]) {
            this.availableDocuments = DOCUMENT_MAPPINGS[typeValue];
        }
    }

    onDocumentTypeChange(docCode: string) {
        const selectedDoc = this.availableDocuments.find(d => d.code === docCode);
        if (selectedDoc) {
            this.form.patchValue({
                documentCode: selectedDoc.code,
                name: selectedDoc.name
            });
        }
    }
    onBack() {
        this.router.navigateByUrl("/admin/setting/withdrawal-sample-doc");
    }

    loadData(id: number) {
        this.isLoading = true;
        this.wsService.getWithdrawalSampleDocumentGet(id).subscribe(
            (res) => {
                this.form.patchValue(res);


                if (res.withdrawalType) {
                    const typeStr = res.withdrawalType.toString();


                    if (DOCUMENT_MAPPINGS[typeStr]) {
                        this.availableDocuments = DOCUMENT_MAPPINGS[typeStr];
                    }


                    this.selectedDocumentCode = res.documentCode;


                    this.form.patchValue({
                        documentCode: res.documentCode,
                        name: res.name
                    });
                }

                if (res.docUrl) {
                    this.existingFile = {
                        publicLink: res.docUrl,
                        filename: res.name || 'Attached Document'
                    } as FileUploadDto;
                }

                this.isLoading = false;
            },
            (err) => {
                this.isLoading = false;
                this.sa.errorMessage("reject", "Could not load data");
                this.router.navigate(['/admin/setting/withdrawal-sample-doc']);
            }
        );
    }

    onFileUploadSuccess(event: UploadResultPayload) {
        const url = event.fileUploadDto.publicLink;
        this.form.patchValue({ docUrl: url });
        this.form.markAsDirty();
    }

    onFileRemoveSuccess(event: FileUploadDto) {
        this.form.patchValue({ docUrl: null });
        this.existingFile = null;
        this.form.markAsDirty();
    }

    save() {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const actionType = this.isEdit ? "update" : "create";

        this.sa.confirmAction(actionType).then((result) => {
            if (result.isConfirmed) {
                this.isSubmitting = true;
                const dto: WithdrawalSampleDocumentDto = this.form.value;
                const command: UpsertWithdrawalSampleDocumentCommand = {
                    withdrawalSampleDocumentDto: dto
                };

                this.wsService.upsertWithdrawalSampleDocumentPost(command).subscribe(
                    (res) => {
                        this.isSubmitting = false;
                        this.sa.successMessage(actionType);
                        this.router.navigate(['/admin/setting/withdrawal-sample-doc']);
                    },
                    (err) => {
                        this.isSubmitting = false;
                        const msg = err?.error?.message || "Something went wrong";
                        this.sa.errorMessage(actionType, msg);
                    }
                );
            }
        });
    }

    isFieldInvalid(field: string) {
        const control = this.form.get(field);
        return control?.invalid && (control?.dirty || control?.touched);
    }
}
