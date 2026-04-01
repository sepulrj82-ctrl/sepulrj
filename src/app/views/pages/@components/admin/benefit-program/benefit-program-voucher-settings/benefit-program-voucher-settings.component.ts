import {Component, Input, OnDestroy, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {ActivatedRoute, Router} from '@angular/router';
import {finalize, Subject, takeUntil} from 'rxjs';
import {TranslatePipe} from '@ngx-translate/core';

import {CardComponent} from '../../../../@shared/card/card/card.component';
import {CardContentComponent} from '../../../../@shared/card/card-content/card-content.component';
import {CardHeaderComponent} from '../../../../@shared/card/card-header/card-header.component';
import {BtnSpinnerComponent} from '../../../../@shared/btn-spinner/btn-spinner.component';
import {SpinnerComponent} from '../../../../@shared/spinner/spinner.component';

import {BenefitProgramControllerService} from '../../../../../../@services/gen/api/benefitProgramController.service';
import {UpsertVoucherSettingsCommand, VoucherSettingsDto} from '../../../../../../@services/gen';
import {SweetAlertService} from '../../../../../../@services/sweet-alert.service';

@Component({
    selector: 'app-benefit-program-voucher-settings',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        TranslatePipe,
        CardComponent,
        CardContentComponent,
        CardHeaderComponent,
        BtnSpinnerComponent,
        SpinnerComponent,
    ],
    templateUrl: './benefit-program-voucher-settings.component.html',
    styleUrl: './benefit-program-voucher-settings.component.scss',
})
export class BenefitProgramVoucherSettingsComponent implements OnInit, OnDestroy {
    @Input() benefitProgramId: number | null = null;
    voucherSettingsForm: FormGroup;
    benefitProgramTitle: string = '';
    isLoading = false;
    isSubmitting = false;
    hasError = false;
    errorMessage = '';
    hasSettings = false;

    readonly ExpiryPolicyEnum = VoucherSettingsDto.ExpiryPolicyEnum;

    private destroy$ = new Subject<void>();

    constructor(
        private fb: FormBuilder,
        private route: ActivatedRoute,
        private router: Router,
        private benefitProgramService: BenefitProgramControllerService,
        private alertService: SweetAlertService
    ) {
        this.initializeForm();
    }

    ngOnInit(): void {
        // Get benefitProgramId from route params if not provided as Input
        if (!this.benefitProgramId) {
            const id = this.route.snapshot.paramMap.get('id');
            if (id) {
                this.benefitProgramId = +id;
            }
        }

        if (this.benefitProgramId) {
            this.loadVoucherSettings();
        } else {
            this.handleMissingProgramId();
        }

        this.voucherSettingsForm.get('expiryPolicy')?.valueChanges
            .pipe(takeUntil(this.destroy$))
            .subscribe(policy => this.updateFieldValidations(policy));
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private initializeForm(): void {
        this.voucherSettingsForm = this.fb.group({
            voucherCode: ['', [Validators.required, Validators.maxLength(64)]],
            expiryPolicy: [this.ExpiryPolicyEnum.Duration, Validators.required],
            durationDays: [30, [Validators.required, Validators.min(1), Validators.max(3650)]],
            fixedExpiryDate: [null],
            maxTotalPerUser: [1, [Validators.required, Validators.min(1), Validators.max(1000)]],
        });
    }

    private updateFieldValidations(policy: string): void {
        const durationControl = this.voucherSettingsForm.get('durationDays');
        const fixedDateControl = this.voucherSettingsForm.get('fixedExpiryDate');

        if (policy === this.ExpiryPolicyEnum.Duration) {
            durationControl?.setValidators([Validators.required, Validators.min(1), Validators.max(3650)]);
            fixedDateControl?.clearValidators();
            fixedDateControl?.setValue(null);
        } else if (policy === this.ExpiryPolicyEnum.FixedDate) {
            durationControl?.clearValidators();
            durationControl?.setValue(null);
            fixedDateControl?.setValidators([Validators.required]);
        }

        durationControl?.updateValueAndValidity();
        fixedDateControl?.updateValueAndValidity();
    }

    private loadVoucherSettings(): void {
        if (!this.benefitProgramId) {
            return;
        }

        this.isLoading = true;
        this.hasError = false;

        this.benefitProgramService
            .getVoucherSettingsGet(this.benefitProgramId)
            .pipe(
                takeUntil(this.destroy$),
                finalize(() => (this.isLoading = false))
            )
            .subscribe({
                next: (settings: VoucherSettingsDto | null) => {
                    if (settings) {
                        this.hasSettings = true;
                        this.populateForm(settings);
                        this.benefitProgramTitle = settings.benefitProgramTitle || '';
                    } else {
                        this.hasSettings = false;
                        this.initializeDefaultSettings();
                    }
                },
                error: (error) => {
                    if (error.status === 404) {
                        this.hasSettings = false;
                        this.initializeDefaultSettings();
                    } else {
                        this.hasError = true;
                        this.errorMessage = error?.error?.message || 'Failed to load voucher settings';
                    }
                },
            });
    }

    private populateForm(settings: VoucherSettingsDto): void {
        this.voucherSettingsForm.patchValue({
            voucherCode: settings.voucherCode || '',
            expiryPolicy: settings.expiryPolicy || this.ExpiryPolicyEnum.Duration,
            durationDays: settings.durationDays || 30,
            fixedExpiryDate: settings.fixedExpiryDate || null,
            maxTotalPerUser: settings.maxTotalPerUser || null,
        });

        this.voucherSettingsForm.markAsPristine();
    }

    private initializeDefaultSettings(): void {
        this.voucherSettingsForm.markAsPristine();
    }

    private handleMissingProgramId(): void {
        this.hasError = true;
        this.errorMessage = 'Benefit Program ID is required';
    }

    onSubmit(): void {
        if (this.isSubmitting || !this.benefitProgramId) {
            return;
        }

        if (!this.voucherSettingsForm.valid) {
            this.voucherSettingsForm.markAllAsTouched();
            return;
        }

        this.alertService.confirmAction('update').then((result) => {
            if (result.isConfirmed) {
                this.saveVoucherSettings();
            }
        });
    }

    private saveVoucherSettings(): void {
        this.isSubmitting = true;

        const formValue = this.voucherSettingsForm.value;

        const command: UpsertVoucherSettingsCommand = {
            benefitProgramId: this.benefitProgramId!,
            voucherCode: formValue.voucherCode,
            expiryPolicy: formValue.expiryPolicy,
            durationDays: formValue.durationDays,
            fixedExpiryDate: formValue.fixedExpiryDate,
            maxTotalPerUser: formValue.maxTotalPerUser,
        };

        this.benefitProgramService
            .upsertVoucherSettingsPost(command)
            .pipe(
                takeUntil(this.destroy$),
                finalize(() => (this.isSubmitting = false))
            )
            .subscribe({
                next: (response: VoucherSettingsDto) => {
                    this.hasSettings = true;
                    this.alertService.successMessage('update');
                    this.populateForm(response);
                    this.hasError = false;
                },
                error: (error) => {
                    this.alertService.errorMessage('update', error?.error?.message);
                    this.hasError = true;
                    this.errorMessage = error?.error?.message || 'Failed to save voucher settings';
                },
            });
    }

    onReset(): void {
        if (this.isLoading || this.isSubmitting) {
            return;
        }

        this.loadVoucherSettings();
    }

    onRetry(): void {
        this.loadVoucherSettings();
    }

    onBack(): void {
        this.router.navigate(['/admin/benefit-program']);
    }

    get isFormDirty(): boolean {
        return this.voucherSettingsForm.dirty;
    }

    get isFormValid(): boolean {
        return this.voucherSettingsForm.valid;
    }

    get canSave(): boolean {
        return this.isFormValid && this.isFormDirty && !this.isSubmitting;
    }
}
