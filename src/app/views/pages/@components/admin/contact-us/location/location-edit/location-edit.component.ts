import { Component, OnInit } from "@angular/core";
import { FormsModule, NgForm } from "@angular/forms";
import { NgClass, NgForOf, NgIf } from "@angular/common";
import { TranslatePipe,TranslateService } from "@ngx-translate/core";
import {
    ContactLocationDto,
    ContactTimeslotDto,
    ContactUsControllerService,
    UpsertContactLocationCommand,
} from "@services/gen";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { ActivatedRoute, Router } from "@angular/router";
import { SweetAlertService } from "@services/sweet-alert.service";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { BtnProcessComponent } from "../../../../../@shared/btn-process/btn-process.component";
import { HttpClient } from "@angular/common/http";
import { AngularEditorConfig, AngularEditorModule } from "@kolkov/angular-editor";
import { CardFooterComponent } from "../../../../../@shared/card/card-footer/card-footer.component";
import { NgbNav, NgbNavContent, NgbNavItem, NgbNavLink, NgbNavOutlet } from "@ng-bootstrap/ng-bootstrap";
import {LangService} from "@services/lang.service";
import Swal from "sweetalert2";
import {CardContentComponent} from "@views/pages/@shared/card/card-content/card-content.component";
import {CardComponent} from "@views/pages/@shared/card/card/card.component";

interface DayConfig {
    key: string;
    label: string;
    labelEn: string;
}

@Component({
    selector: "app-location-edit",
    standalone: true,
    imports: [
        FormsModule,
        NgIf,
        NgForOf,
        NgClass,
        TranslatePipe,
        SpinnerComponent,
        BtnProcessComponent,
        AngularEditorModule,
        CardFooterComponent,
        NgbNav,
        NgbNavItem,
        NgbNavLink,
        NgbNavContent,
        NgbNavOutlet,
        CardContentComponent,
        CardComponent,
    ],
    templateUrl: "./location-edit.component.html",
    styleUrl: "./location-edit.component.scss",
})
export class LocationEditComponent implements OnInit {
    isLoading: boolean = false;
    isSubmitting: boolean = false;
    id: number;
    locationDto: ContactLocationDto;
    isEditMode = false;
    mapUrl: SafeResourceUrl;

    timeslots: ContactTimeslotDto[] = [];
    activeTimeslotType: string
    activeDayCounter: string = 'MONDAY';
    activeDayHotline: string = 'MONDAY';

    days: DayConfig[] = [
        { key: 'MONDAY', label: 'Isnin', labelEn: 'Monday' },
        { key: 'TUESDAY', label: 'Selasa', labelEn: 'Tuesday' },
        { key: 'WEDNESDAY', label: 'Rabu', labelEn: 'Wednesday' },
        { key: 'THURSDAY', label: 'Khamis', labelEn: 'Thursday' },
        { key: 'FRIDAY', label: 'Jumaat', labelEn: 'Friday' },
        { key: 'SATURDAY', label: 'Sabtu', labelEn: 'Saturday' },
        { key: 'SUNDAY', label: 'Ahad', labelEn: 'Sunday' },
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
            ["undo", "redo", "strikeThrough", "subscript", "superscript", "indent", "outdent", "heading", "fontName"],
            ["textColor", "backgroundColor", "customClasses", "insertImage", "insertVideo", "insertHorizontalRule", "removeFormat"],
        ],
    };

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private httpClient: HttpClient,
        private sanitizer: DomSanitizer,
        private sa: SweetAlertService,
        private cus: ContactUsControllerService,
        protected langService: LangService,
        private translate: TranslateService
    ) {}

    ngOnInit(): void {
        this.route.queryParams.subscribe((params) => {
            this.id = params["id"] ? Number(params["id"]) : null;
            if (this.id) {
                this.isEditMode = true;
                this.getLocation();
            } else {
                this.initLocation();
            }
        });
    }

    initLocation() {
        this.locationDto = {
            label: "",
            counterOperationLabel: "",
            counterOperationLabelEn: "",
            ltatHotlineOperationLabel: "",
            ltatHotlineOperationLabelEn: "",
            address: "",
            addressEn: "",
            map: "",
        } as ContactLocationDto;

        this.timeslots = [];
    }

    getDayLabel(day: DayConfig): string {
        return this.langService.currentLocale === 'English' ? day.labelEn : day.label;
    }

    getLocation() {
        this.isLoading = true;
        this.cus.getContactLocationGet(this.id).subscribe(
            (res) => {
                this.locationDto = res;
                this.mapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.locationDto.map);
                this.loadTimeslots();
                this.isLoading = false;
            },
            (error) => {
                this.isLoading = false;
                console.log(error);
            }
        );
    }

    loadTimeslots() {
        if (!this.id) return;

        this.cus.getListContactTimeslotByLocationIdGet(this.id)
        .subscribe(
            (res) => {
                this.timeslots = res || [];
                console.log('Loaded timeslots:', this.timeslots);
            },
            (error) => {
                console.error('Error loading timeslots:', error);
                this.timeslots = [];
            }
        );
    }

    slotsByDay(dayOfWeek: string): ContactTimeslotDto[] {
        return this.timeslots.filter(t => t.dayOfWeek === dayOfWeek);
    }

    countSlots(dayOfWeek: string): number {
        return this.slotsByDay(dayOfWeek).length;
    }

    addTimeSlot(dayOfWeek: string, type: string) {
        console.log('🔵 Adding ${type} for:', dayOfWeek);  // Debug

        const newSlot: ContactTimeslotDto = {
            dayOfWeek: dayOfWeek as any,
            startTime: '09:00' as any,
            endTime: '17:00' as any,
            timeslotType: type as any,
            active: true,
            locationId: this.id,
        };

        this.timeslots.push(newSlot);
        console.log('🟢 Timeslots now:', this.timeslots);  // Debug
    }

    // check for overlap timeslot
    checkOverlap(newSlot: ContactTimeslotDto): { hasOverlap: boolean, conflictSlot?: ContactTimeslotDto } {
        const sameDayTypeSlots = this.timeslots.filter(t =>
            t.dayOfWeek === newSlot.dayOfWeek &&
            t.timeslotType === newSlot.timeslotType &&
            t !== newSlot
        );

        const newStart = this.timeToMinutes(newSlot.startTime as string);
        const newEnd = this.timeToMinutes(newSlot.endTime as string);

        for (const existing of sameDayTypeSlots) {
            const existingStart = this.timeToMinutes(existing.startTime as string);
            const existingEnd = this.timeToMinutes(existing.endTime as string);

            if (newStart < existingEnd && newEnd > existingStart) {
                return { hasOverlap: true, conflictSlot: existing };
            }
        }

        return { hasOverlap: false };
    }

    // Helper method to convert time to minutes for comparison
    timeToMinutes(timeStr: string): number {
        if (!timeStr) return 0;

        const parts = timeStr.split(':');
        const hours = parseInt(parts[0]);
        const minutes = parseInt(parts[1] || '0');

        return hours * 60 + minutes;
    }

    validateTimeslot(slot: ContactTimeslotDto) {
        // Check if start time is before end time
        if (slot.startTime && slot.endTime) {
            const start = this.timeToMinutes(slot.startTime as string);
            const end = this.timeToMinutes(slot.endTime as string);

            if (start >= end) {
                console.warn('admin.contactSetting.location.edit.timeslotError');
                return false;
            }
        }

        // Check for overlaps
        const validation = this.checkOverlap(slot);
        if (validation.hasOverlap) {
            console.warn('admin.contactSetting.location.edit.timeslotOverlap', validation.conflictSlot);
            return false;
        }

        return true;
    }


    // Filter by day AND type
    slotsByDayAndType(dayOfWeek: string, type: string): ContactTimeslotDto[] {
        return this.timeslots.filter(t =>
            t.dayOfWeek === dayOfWeek && t.timeslotType === type
        );
    }

    // Count slots by day and type
    countSlotsByDayAndType(dayOfWeek: string, type: string): number {
        return this.slotsByDayAndType(dayOfWeek, type).length;
    }

    // Count all slots by type
    countSlotsByType(type: string): number {
        return this.timeslots.filter(t => t.timeslotType === type).length;
    }

    removeTimeSlot(slot: ContactTimeslotDto) {
        const day = this.days.find(d => d.key === slot.dayOfWeek);
        const dayName = day ? this.getDayLabel(day) : slot.dayOfWeek;
        const timeRange = `${slot.startTime} - ${slot.endTime}`;
        console.log(`slots`, this.timeslots)

        const confirmMessage = `${this.translate.instant('admin.contactSetting.location.edit.timeslotOverlap')} ${this.translate.instant('admin.contactSetting.location.edit.btnDelete')} ${dayName} (${timeRange})`

        this.sa.confirmAction("delete", confirmMessage).then((result) => {
            if (result.isConfirmed) {
                const index = this.timeslots.findIndex(i => i.id === slot.id);
                debugger
                if (index > -1) {
                    if (this.timeslots[index].id) {
                        this.deleteTimeslot(this.timeslots[index].id, index);
                    } else {
                        this.timeslots.splice(index, 1);
                        this.sa.successMessage("delete");
                        console.log('Timeslot removed locally:', slot);
                    }
                }
            }
        });
    }

    trackByIndex(index: number): number {
        return index;
    }

    onSubmit(form: NgForm) {
        if (this.isSubmitting) {
            return;
        }

        if (!form.form.valid) {
            form.form.markAllAsTouched();
            this.isSubmitting = false;
            return;
        }

        this.sa.confirmAction("update").then((result) => {
            if (result.isConfirmed) {
                this.isSubmitting = true;

                const locationCommand: UpsertContactLocationCommand = {
                    contactLocation: { ...this.locationDto }
                };

                this.cus.upsertContactLocationPost(locationCommand).subscribe(
                    (res) => {
                        this.locationDto = res;
                        this.id = res.id;

                        if (this.timeslots.length > 0) {
                            this.saveTimeslots();
                        } else {
                            this.finishSubmit();
                        }
                    },
                    (error) => {
                        this.isSubmitting = false;
                        this.sa.errorMessage(
                            this.isEditMode ? "update" : "create",
                            error?.error?.message
                        );
                    }
                );
            } else {
                this.isSubmitting = false;
            }
        });
    }

    // Save timeslots
    saveTimeslots() {
        const command = {
            locationId: this.id,
            contactTimeslots: this.timeslots.map(slot => ({
                ...slot,
                contactLocation: { id: this.id }
            }))
        };

        this.cus.upsertAllContactTimeslotPost(command)
        .subscribe(
            (res) => {
                console.log('Timeslots saved:', res);
                this.finishSubmit();
            },
            (error) => {
                this.isSubmitting = false;
                const errorMsg = error?.error?.message || '';

                if (errorMsg.includes('Overlapping timeslots detected')) {
                    const translatedError = this.translate.instant('admin.contactSetting.location.edit.timeslotOverlapError');
                    this.sa.errorMessage("update", translatedError);
                } else {
                    this.sa.errorMessage("update", errorMsg);
                }
            }
        );
    }


    deleteTimeslot(slotId: number, index?: number) {
        this.cus.deleteContactTimeslotPost(slotId)
        .subscribe(
            () => {
                this.timeslots.splice(index, 1);
                this.sa.successMessage("delete");
                console.log('Timeslot deleted:', slotId);
            },
            (error) => {
                console.error('Error deleting timeslot:', error);
            }
        );
    }

    finishSubmit() {
        this.isSubmitting = false;
        this.sa.successMessage(this.isEditMode ? "update" : "create");
        this.router.navigateByUrl("/admin/contact-us/location/list");
    }

    onBack() {
        this.router.navigateByUrl("/admin/contact-us/location/list");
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

    // Copy timeslots from one day to another
    copyFromDay(source: string, target: string, type: string) {
        console.log(`Copying ${type} from ${source} to ${target}`);

        // Get source days timeslots
        const sourceSlots = this.timeslots.filter(t =>
            t.dayOfWeek === source && t.timeslotType === type
        );

        if (sourceSlots.length === 0) {
            const day = this.days.find(d => d.key === source);
            const dayName = day ? this.getDayLabel(day) : source;

            Swal.fire({
                icon: 'info',
                title: this.translate.instant('admin.contactSetting.location.edit.noTimeslotToCopy'),
                text: `${dayName} ${this.translate.instant('admin.contactSetting.location.edit.noTimeslotForDay')}`,
                confirmButtonText: 'OK'
            });
            return;
        }
        for (let i = this.timeslots.length - 1; i >= 0; i--) {
            const slot = this.timeslots[i];
            if (slot.dayOfWeek === target &&
                slot.timeslotType === type &&
                !slot.id) {  // Only remove unsaved slots
                this.timeslots.splice(i, 1);
            }
        }

        // Copy source slots to target day
        sourceSlots.forEach(sourceSlot => {
            const newSlot: ContactTimeslotDto = {
                dayOfWeek: target as any,
                startTime: sourceSlot.startTime,
                endTime: sourceSlot.endTime,
                timeslotType: type as any,
                active: sourceSlot.active ?? true,
                locationId: this.id,
            };

            this.timeslots.push(newSlot);
        });

        console.log('Timeslots after copy:', this.timeslots);
    }

//  Show alert
    async copyFromDayModal(targetDay: string, type: string) {
        const inputOptions: Record<string, string> = {};
        this.days.forEach((d) => {
            inputOptions[d.key] = this.getDayLabel(d);
        });

        const result = await Swal.fire({
            title: this.translate.instant('admin.contactSetting.location.edit.copyTimeslotTitle'),
            text: this.translate.instant('admin.contactSetting.location.edit.copyTimeslotText'),
            input: "select",
            inputOptions,
            inputValue: "MONDAY",
            showCancelButton: true,
            confirmButtonText: this.translate.instant('admin.contactSetting.location.edit.btnCopy'),
            cancelButtonText: this.translate.instant('common.btnCancel'),
        });

        if (result.isConfirmed && result.value) {
            const sourceDay = result.value as string;
            this.copyFromDay(sourceDay, targetDay, type);
            this.toastSuccess(`${this.translate.instant('admin.contactSetting.location.edit.copiedTimeslot')} ${inputOptions[sourceDay]}`);
        }
    }
}
